# Project Metamorphosis
## Foundational Directive and Phase I — Architectural Archaeology

### 1. Mission

We are commencing **Metamorphosis**, a comprehensive architectural reimagining and eventual reconstruction of Mutable OS.

Mutable has reached a stage where its conceptual richness and accumulated functionality deserve a substantially cleaner, more coherent, more efficient and more human-readable implementation.

Metamorphosis is not a conventional refactoring exercise. Nor is it an invitation to invent an entirely different application.

Its purpose is to preserve the essential identity, philosophy, capabilities and accumulated discoveries of Mutable while reconsidering how those things should be realised in software.

The existing Mutable application is simultaneously:

- An executable reference implementation.
- A repository of accumulated domain knowledge.
- A record of technical experimentation.
- A source of proven implementation techniques.
- A source of architectural problems we wish to overcome.

**The existing implementation is evidence, not authority.**

We must distinguish what Mutable fundamentally is from how Mutable happens to have been implemented.

### 2. Immediate instructions

Create a new directory named `metamorphosis` at the root of the existing Mutable project.

This directory will eventually contain the reconstructed Mutable application. For the foreseeable future, however, it is exclusively an architectural and specification workspace.

**Do not commence implementation.**

During this phase:

- Do not modify the existing Mutable implementation.
- Do not refactor existing source files.
- Do not scaffold a new application.
- Do not initialise a new framework or package structure.
- Do not create production source code.
- Do not create executable architectural tooling.
- Do not install new dependencies.
- Do not prematurely commit to implementation technologies or patterns.

Clearly demarcated pseudocode is permitted where it illuminates an algorithm, contract, responsibility or interaction.

Architectural diagram source, structured specification documents and declarative architectural metadata are also permitted.

All new work must reside within `metamorphosis/`.

### 3. The objective: specification before implementation

Our ambition is to specify almost the entirety of the reconstructed Mutable before writing its production code.

We want to establish:

- Its fundamental philosophy and principles.
- Its canonical domain concepts.
- Its architectural boundaries.
- Its compositional grammar.
- Its component responsibilities.
- Its data and identity models.
- Its operational semantics.
- Its interaction protocols.
- Its rendering strategies.
- Its extension mechanisms.
- Its performance requirements.
- Its behavioural invariants.
- Its verification criteria.

By the time implementation commences, a developer or AI agent should be able to receive a narrowly bounded architectural specification and implement it without having to independently reinvent the surrounding architecture.

The specification must remain open to revision. Uncertainty must be explicitly recorded rather than concealed beneath premature design decisions.

### 4. The Architecture Atlas

The principal deliverable of Metamorphosis will be a comprehensive, navigable **Architecture Atlas**.

The Atlas should describe Mutable through multiple complementary architectural dimensions and at progressively finer levels of granularity.

Think of this as a multidimensional architectural map rather than a conventional collection of UML diagrams.

The Atlas must be useful to a human architect overseeing the project, not merely to AI agents consuming technical documentation.

Prioritise:

- Clear visual hierarchy.
- Legible diagrams.
- Concise explanations.
- Navigable architectural entities.
- Progressive disclosure.
- Consistent terminology.
- Explicit relationships.
- Traceability to existing implementation evidence.
- Clear distinctions between observed behaviour and proposed architecture.

Use Markdown, Mermaid, SVG, PlantUML-compatible diagram descriptions where appropriate, and structured declarative specifications.

Prefer formats that can be inspected directly within the repository without requiring a new application to be built.

Do not produce enormous diagrams that attempt to explain everything simultaneously.

### 5. Multidimensional architectural modelling

Begin with the following architectural dimensions. These constitute a proposed modelling framework, not a claim that a formal 6D UML standard exists.

| Dimension | Central concern |
|---|---|
| Structural | What constitutes the system? |
| Behavioural | What does the system do? |
| Interactional | How do its constituent parts communicate? |
| Informational | What information exists, and how is it represented and preserved? |
| Presentational | How is information rendered and experienced? |
| Extensibility | How can the system acquire new capabilities? |
| Operational | How does the system execute, schedule, coordinate and recover? |
| Temporal | How do state, identity and provenance evolve over time? |
| Performance | What determines responsiveness, scalability and resource consumption? |

Investigate whether further dimensions are justified, including deployment, security, accessibility and verification.

Do not mechanically require every architectural entity to possess a diagram in every dimension. Use the dimensions that meaningfully illuminate that entity.

The same architectural entity must retain a consistent identity across all its representations.

A Document, for example, should not become a different conceptual object merely because we are examining its persistence, rendering or editing behaviour.

This is an application of Mutable's own philosophy:

**Same Thing. Many Forms.**

### 6. Architectural magnification

Every major architectural area must be capable of progressive decomposition.

Suggested levels include:

| Level | Scope | Illustrative example |
|---|---|---|
| L0 | Ecosystem | Mutable OS |
| L1 | Architectural domain | Document infrastructure |
| L2 | Subsystem | Standoff text editing |
| L3 | Module | Annotation range management |
| L4 | Component | Range transformation |
| L5 | Operation | Transform a range after deletion |
| L6 | Algorithm and invariants | Boundary cases, coordinate rules and expected outcomes |

These levels are illustrative, not a mandatory class hierarchy.

Some areas will require greater granularity than others.

Decompose an architectural entity until its responsibilities, dependencies, behaviour and constraints can be clearly understood.

Do not confuse decomposition with the proliferation of classes, services or abstractions.

### 7. Architectural entities and their passports

Assign stable architectural identifiers to significant entities.

Each entity should possess a concise architectural passport containing, where applicable:

- Stable identifier.
- Name and definition.
- Architectural level.
- Parent entity.
- Responsibility.
- Explicit non-responsibilities.
- Constituent entities.
- Public contracts.
- Inputs and outputs.
- State ownership.
- Dependencies.
- Forbidden dependencies.
- Commands and events.
- Behavioural invariants.
- Lifecycle.
- Extension points.
- Performance considerations.
- Failure conditions.
- Verification requirements.
- Existing implementation references.
- Outstanding architectural questions.
- Decision status.

Entities may be subsystems, modules, types, protocols, capabilities, algorithms or individual operations.

Do not assume that every architectural entity must correspond to a class or even a distinct source file.

Architectural entities should be cross-referenced so that the Atlas can eventually be understood as a graph of related concepts.

### 8. Three distinct architectural perspectives

Maintain a rigorous distinction between:

**AS-IS — Observed Mutable**

What the existing application actually does and how it currently does it.

**TO-BE — Proposed Metamorphosis**

How the reconstructed application should be organised.

**TRANSITION — Preservation and transformation**

What must be preserved, reconsidered, replaced, consolidated or retired.

Never silently promote an observed implementation pattern into a proposed architectural requirement.

Similarly, never discard an existing capability merely because its implementation is difficult to understand.

Where existing behaviour appears accidental, contradictory or undesirable, identify it explicitly for review.

### 9. Source archaeology and reference anchors

A central part of the investigation is identifying valuable locations within the existing Mutable codebase.

Create a catalogue of **source reference anchors**.

These are pointers to locations that we may wish to revisit for:

- Algorithmic inspiration.
- Historical design knowledge.
- Proven optimisation techniques.
- Subtle behavioural details.
- Important edge cases.
- Existing tests.
- Examples of successful architectural patterns.
- Examples of architectural problems to avoid.

Each reference should identify:

- Repository-relative file path.
- Relevant class, function, type or symbol.
- Line range where useful.
- Repository revision or commit identifier where available.
- Why the reference matters.
- What has been learned from it.
- Whether it is recommended for preservation, reconsideration or avoidance.

Use relative Markdown links wherever practical.

Do not rely exclusively on line numbers, since these may change.

Do not copy substantial bodies of existing implementation into the specification.

Reference anchors are archaeological markers, not instructions to reproduce the referenced code.

### 10. Macroarchitecture: Mutable as an operating environment

Mutable is more than a text editor surrounded by auxiliary features.

Investigate its architecture as a coherent desktop operating environment containing multiple applications, shared capabilities and independently meaningful knowledge objects.

The macroarchitectural investigation must include at least the following areas.

#### 10.1 Desktop and application shell

Investigate:

- The desktop view.
- Application discovery and launching.
- Application switching.
- Window management.
- Window identity and lifecycle.
- Focus ownership.
- Z-order.
- Minimisation and restoration.
- Multiple windows belonging to the same application.
- Multiple views of the same underlying object.
- Workspace and session restoration.
- Desktop-level commands.
- Application-level commands.
- The relationship between the operating environment and its constituent applications.

Determine which responsibilities belong to the desktop shell, which belong to application hosts and which belong to individual applications.

Avoid allowing applications to acquire unnecessary knowledge of their host environment.

#### 10.2 Application boundaries

Investigate the boundaries and shared requirements of Mutable applications, including where present or proposed:

- Flint.
- Scroll.
- Dialectic.
- Dossier.
- Cavern.
- CARDex.
- Quill.
- Acetate.
- Orb.
- Phosphor.
- Thesis.
- Planetarium.
- TEI Studio.

Distinguish applications from document types, capabilities, services, views and embedded components.

An object such as a Document or Dossier should not necessarily belong to the application through which it is being experienced.

Investigate how independently meaningful objects can be opened, embedded, projected, edited or inspected in different environments.

#### 10.3 Universal but overridable input gateway

Give particular attention to the architecture of input handling.

Mutable should possess a coherent input-routing model that can accommodate:

- Keyboard events.
- Keyboard shortcuts.
- Text composition and IME input.
- Mouse and pointer events.
- Touch input.
- Drag and drop.
- Clipboard operations.
- Context menus.
- Command palettes.
- Application-specific gestures.
- Embedded editors and interactive blocks.

Investigate a universal input gateway with explicit mechanisms for contextual override, delegation, interception and consumption.

The gateway should provide coherence without becoming an omniscient monolith.

Examine the relationship between:

- Operating environment.
- Active window.
- Application.
- Focused view.
- Active document.
- Focused block.
- Embedded component.
- Current interaction mode.
- Selection and caret ownership.

Model how an input event is resolved into an intended operation, how ownership is established and how conflicting handlers are reconciled.

Particularly investigate how embedded components such as CodeMirror or an SVG text editor can claim input without causing interference with the surrounding document editor.

Account for native browser behaviour, accessibility, composition events and the ability of a handler to decline an event.

Produce sequence diagrams for representative input-routing scenarios.

#### 10.4 Shared infrastructure

Investigate shared infrastructure for:

- Commands and events.
- Object identity.
- Document access.
- Semantic graph access.
- Persistence.
- Transactions.
- Undo and redo.
- Clipboard and interchange.
- Search and discovery.
- Capabilities and permissions.
- Application and block registration.
- Rendering and projection.
- Background work.
- Error handling and diagnostics.

Determine which capabilities genuinely belong to shared infrastructure and which should remain local.

Do not introduce a global service merely because two applications perform superficially similar operations.

### 11. Microarchitecture: the standoff property text editor

The core standoff property text editor is of exceptional importance.

It is one of the foundational technologies from which Mutable has evolved, and it must receive a substantially deeper investigation than an ordinary application component.

We do not want a generic rich-text editor onto which semantic annotations have subsequently been attached.

We want a text engine whose fundamental architecture recognises the independence of text, semantic annotation, rendering and interaction.

#### 11.1 Recover the historical design knowledge

Investigate the evolution of the editor insofar as evidence is available in the repository, documentation and version history.

Pay particular attention to the foundational concepts of:

- Characters.
- Cells.
- SPAN elements.
- Character-to-DOM correspondence.
- Standoff properties.
- Ranges.
- Anchors.
- Text mutations.
- Geometric information.
- Semantic annotations.
- Independent annotation rendering.

Do not casually discard the character-level SPAN model merely because conventional web editors favour larger text nodes.

The model has historically enabled forms of semantic interaction, precise annotation, overlapping ranges and geometric manipulation that are central to Mutable.

Equally, do not assume that every historical implementation choice remains optimal.

Investigate which characteristics are essential, which are advantageous and which are incidental.

#### 11.2 Establish the fundamental distinctions

The architecture must clearly distinguish between:

- Logical text.
- Text storage.
- Character identity, where required.
- Logical character positions.
- Cells.
- DOM SPAN elements.
- Selection and caret state.
- Annotation ranges.
- Semantic identity.
- Layout geometry.
- Visual representations.
- Persistence representations.

Determine which relationships must be permanent and which can be transient or derived.

Investigate whether the existing Cell abstraction combines responsibilities that should be separated.

Do not assume that a Cell must always own a DOM node, nor that every logical character must always have a live DOM representation.

Conversely, do not eliminate the ability to establish precise and efficient character-to-SPAN correspondence where required for interactive editing.

Make these distinctions explicit in the architectural diagrams.

#### 11.3 Character semantics and indexing

Investigate:

- Unicode code points.
- UTF-16 code units.
- Grapheme clusters.
- Combining characters.
- Emoji and compound characters.
- Bidirectional text.
- Whitespace.
- Line breaks.
- Logical versus visual ordering.
- Coordinate and offset conventions.

Establish what Mutable means by a character, a Cell and a text position.

Document the consequences of those definitions for editing, annotation, import, export, persistence and rendering.

Do not allow different subsystems to silently adopt incompatible indexing conventions.

#### 11.4 Text operations

Model the complete lifecycle of fundamental text operations, including:

- Insertion.
- Deletion.
- Replacement.
- Selection.
- Copying and pasting.
- Splitting blocks.
- Merging blocks.
- Moving text.
- Dragging text.
- Undo and redo.
- Multi-range operations.
- Composition input.

For each operation, investigate:

- Preconditions.
- Inputs.
- State changes.
- Effects on Cells.
- Effects on SPANs.
- Effects on standoff properties.
- Effects on anchors and selections.
- Rendering consequences.
- Persistence consequences.
- Failure and recovery behaviour.

Produce precise behavioural specifications and diagrams for boundary cases.

#### 11.5 Standoff property mechanics

Investigate the canonical representation and lifecycle of standoff properties.

Include:

- Overlapping annotations.
- Nested annotations.
- Crossing annotations.
- Zero-width anchors.
- Boundary affinity.
- Range transformation.
- Annotation creation and retirement.
- Annotation identity.
- Cross-block annotations.
- Annotation cloning.
- Semantic entity references.
- Annotation-specific behaviour.
- Annotation rendering strategies.
- Temporary versus persistent annotations.

Investigate how annotations respond to every significant text mutation.

Give particular attention to cases where a mutation partially or completely consumes an annotation.

Include Ghost Blocks and the preservation of retired text and associated annotations in the investigation.

Specify transformation rules through diagrams, tables, examples and clearly marked pseudocode.

#### 11.6 Rendering and geometry

Investigate the relationship between logical text and its visual realisation.

Include:

- Character-level SPAN rendering.
- DOM lifecycle.
- Incremental updates.
- Layout measurement.
- Cached character geometry.
- Range geometry.
- SVG annotation rendering.
- Overlapping visual annotations.
- Geometry invalidation.
- Selection rendering.
- Virtualisation.
- Viewport-aware rendering.
- Adaptive level of detail.
- Read-only projections.
- Alternative HTML representations.
- Terminal representations where relevant.

Recover lessons from Mutable's historical rendering and performance investigations.

In particular, examine opportunities to reuse known character geometry rather than repeatedly measuring DOM elements unnecessarily.

Investigate how SVG annotation renderers can consume geometric information through well-defined interfaces rather than being unnecessarily coupled to the editor's internal Cell implementation.

The architecture should permit different representations of the same text without requiring the semantic model to be reconstructed for each representation.

#### 11.7 Efficiency as an architectural concern

Performance must not be deferred until after implementation.

Investigate:

- Algorithmic complexity.
- Memory consumption per character and annotation.
- DOM node counts.
- Allocation patterns.
- Reactive subscription granularity.
- Incremental versus wholesale updates.
- Annotation lookup.
- Range transformation costs.
- Layout measurement frequency.
- SVG update costs.
- Document loading.
- Persistence frequency.
- Large-document behaviour.
- Multi-document behaviour.
- Multiple simultaneous projections.

Identify existing optimisation techniques worth preserving.

Where an architectural question cannot be settled without experimentation, record a proposed future benchmark or technical experiment.

Do not implement that experiment during the current phase.

Distinguish measured historical evidence from theoretical expectations.

### 12. Canonical domain ontology

Investigate and progressively establish Mutable's fundamental domain vocabulary.

Candidate concepts include:

- Document.
- Block.
- Container.
- Cell.
- Character.
- Range.
- Anchor.
- Selection.
- Standoff Property.
- Entity.
- Mention.
- Claim.
- Claim Qualifier.
- Trait.
- Relationship.
- Dossier.
- Projection.
- Portal.
- Waypoint.
- Trail.
- Surface.
- Face.
- Edge.
- Layer.
- Attachment.
- Command.
- Event.
- Transaction.
- Capability.

This is a provisional inventory.

Determine which concepts are genuinely primitive, which are composites, which are contextual roles and which are implementation details.

Identify synonymous or conflicting terminology in the existing application.

Create a glossary that can become authoritative once reviewed.

### 13. Compositional architecture and Material Grammar

Investigate whether apparently distinct Mutable features can be understood as compositions of more fundamental capabilities.

Relevant examples include:

- Reversible Blocks.
- Folio spreads.
- Stacked Notes.
- Envelopes.
- Portals.
- Liminal Spaces.
- Ghost Blocks.
- Pivot panels.
- Scrolls.
- Tethers.
- Trails and Waypoints.
- Dossiers.

Do not immediately design a separate infrastructure for each feature.

Investigate commonalities in their:

- Composition.
- Identity.
- Projection.
- Containment.
- Anchoring.
- Spatial placement.
- Material affordances.
- Lifecycle.
- Persistence.
- Interaction.
- Rendering.

The objective is to discover a coherent grammar from which these features can be constructed.

However, resist premature generalisation. A shared abstraction must earn its existence through demonstrable commonality.

### 14. Human-readable software as a constitutional requirement

The eventual implementation must be designed for human comprehension.

Architectural quality is not synonymous with the number of patterns, layers or abstractions employed.

The proposed architecture should encourage:

- Small, concise functions.
- Clear responsibilities.
- Explicit dependencies.
- Predictable code organisation.
- Cohesive modules.
- Well-defined public interfaces.
- Intentional extension points.
- Local reasoning.
- Straightforward control flow.
- Independently testable behaviour.

Avoid architectural designs likely to produce:

- Byzantine call chains.
- Omniscient managers.
- Excessive indirection.
- Gratuitous factories.
- Deep inheritance hierarchies.
- Unnecessary reactive machinery.
- Circular dependencies.
- Implicit global state.
- Unclear ownership.
- Duplicated sources of truth.

A human developer should be able to navigate from the Architecture Atlas to the relevant implementation without requiring an AI to explain the intervening code.

### 15. Proposed workspace organisation

Establish an initial documentation structure resembling the following:

```text
metamorphosis/
├── README.md
├── AGENTS.md
├── constitution/
│   ├── principles.md
│   └── engineering-requirements.md
├── atlas/
│   ├── INDEX.md
│   ├── architectural-dimensions.md
│   ├── magnification-levels.md
│   ├── ecosystem/
│   ├── macroarchitecture/
│   ├── microarchitecture/
│   └── cross-cutting/
├── ontology/
│   ├── glossary.md
│   ├── entity-catalogue.md
│   └── relationships.md
├── archaeology/
│   ├── INDEX.md
│   ├── source-inventory.md
│   ├── feature-inventory.md
│   ├── historical-lessons.md
│   └── reference-anchors/
├── specifications/
│   ├── INDEX.md
│   ├── desktop/
│   ├── applications/
│   ├── input/
│   ├── documents/
│   ├── text/
│   ├── standoff/
│   ├── semantics/
│   ├── rendering/
│   ├── persistence/
│   └── composition/
├── diagrams/
├── decisions/
├── verification/
├── research/
└── progress/
    ├── specification-matrix.md
    ├── open-questions.md
    └── phase-reports/
```

This structure is provisional.

Adapt it if the investigation reveals a better organisation, but explain significant departures.

Avoid creating large numbers of empty documents merely to populate the hierarchy.

The workspace must remain navigable and economical.

### 16. Architectural diagram requirements

The Atlas should employ an appropriate combination of:

- System context diagrams.
- Architectural decomposition trees.
- Component diagrams.
- Domain and class diagrams.
- Sequence diagrams.
- State machines.
- Activity diagrams.
- Dependency graphs.
- Data lifecycle diagrams.
- Object identity diagrams.
- Input-routing diagrams.
- Rendering pipeline diagrams.
- Text and annotation transformation diagrams.
- Performance and resource models.
- Comparative as-is and to-be diagrams.

For every significant diagram, identify:

- Its purpose.
- Its architectural dimension.
- Its magnification level.
- Its scope.
- The architectural entities represented.
- Whether it describes observed or proposed architecture.
- Supporting evidence.
- Outstanding uncertainties.

Use consistent identifiers across diagrams.

Provide links from higher-level diagrams to more detailed diagrams and architectural passports.

Where ordinary UML notation is insufficient, devise a clear domain-specific visual notation and document its legend.

### 17. Specification maturity and oversight

Establish a specification matrix that allows the human architect to assess progress across architectural domains, dimensions and magnification levels.

Suggested maturity states:

- Uninvestigated.
- Investigated.
- Drafted.
- Under review.
- Approved.
- Deferred.
- Requires experimental validation.

Do not equate the existence of a document with the completion of a specification.

A specification should be considered mature only when its responsibilities, behaviour, boundaries, dependencies and significant uncertainties are adequately understood.

Maintain an explicit register of architectural questions requiring human decisions.

Do not silently resolve consequential architectural questions merely to maintain momentum.

### 18. First assignment — Phase I: Architectural Archaeology and Atlas Foundation

Do not attempt to complete the entire Metamorphosis specification in a single pass.

The immediate assignment is to establish its foundations.

Undertake the following:

1. Create the `metamorphosis/` workspace.
2. Record this directive as the foundational project mandate.
3. Investigate the existing repository structure and available architectural documentation.
4. Identify the major architectural domains of Mutable.
5. Produce an initial source and feature inventory.
6. Establish the architectural modelling conventions.
7. Produce the first high-level Architecture Atlas diagrams.
8. Establish a provisional domain ontology.
9. Identify the principal desktop, window-management and application-boundary concerns.
10. Identify the existing input-handling infrastructure and its principal architectural concerns.
11. Locate the foundational text, Cell, SPAN and standoff property implementations.
12. Identify important historical optimisation techniques and editor design decisions supported by available evidence.
13. Create the initial source reference anchor catalogue.
14. Identify significant architectural weaknesses, uncertainties and opportunities.
15. Propose a sequenced investigation programme for the remaining specification work.

The initial diagrams should include, at minimum:

- Mutable ecosystem context.
- Desktop and application architecture.
- Architectural domain decomposition.
- Document and semantic object relationships.
- Input routing.
- Text, Cell, SPAN and standoff property relationships.
- Text mutation and annotation transformation lifecycle.
- Rendering and geometry dependencies.
- Preliminary specification coverage matrix.

These initial diagrams may be provisional. Mark them accordingly.

### 19. Phase I report

Conclude the assignment with a report at:

`metamorphosis/progress/phase-reports/PHASE_01_ARCHITECTURAL_ARCHAEOLOGY_REPORT.md`

The report should provide:

- Executive summary.
- Workspace structure.
- Links to all principal deliverables.
- Major architectural discoveries.
- Important historical lessons recovered.
- Existing implementation patterns worth preserving.
- Existing implementation patterns requiring reconsideration.
- Initial architectural diagrams.
- Areas requiring deeper investigation.
- Architectural questions requiring human guidance.
- Evidence limitations.
- Proposed next phase.

Include a concise reading order so that the human architect can review the findings efficiently.

Do not bury important conclusions beneath exhaustive source inventories.

### 20. Stop condition

Upon completing Phase I, stop and submit the findings for review.

Do not commence Phase II automatically.

Do not commence implementation.

The Architecture Atlas and its accompanying specifications will be developed iteratively under human architectural oversight.

Our objective is not simply to reconstruct Mutable.

It is to understand Mutable sufficiently well that its reconstruction can be deliberate, coherent, efficient and enduring.

**Project Metamorphosis**

*Preserve the identity. Transform the architecture.*

## Glossary

- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Anchor](../ontology/glossary.md#concept-anchor) — A position with affinity, or a durable locator of an object/passage.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
