# Project Metamorphosis
## Phase IV — Desktop Architecture, Application Runtime and Interaction Infrastructure

### 1. Phase III review and authorisation

Phase III has been reviewed and approved.

The investigation has substantially improved the architectural representation of Mutable's knowledge infrastructure, semantic ontology, statement-based knowledge model, knowledge UX, text–graph integration and asynchronous collaboration model.

Preserve the architectural discoveries, source reference anchors, Design Intent Records and outstanding questions established during that phase.

In particular, preserve:

- The expressive statement-based Claim model.
- Independently identifiable participants, qualifiers and evidence records.
- The distinction between source wording, Mention interpretation and authored assertion.
- The distinction between authoritative resources and derived knowledge representations.
- The logical workspace graph spanning multiple physical storage authorities.
- Local-first operation.
- Asynchronous collaboration through workspace packages.
- Optional, locally authorised AI collaboration.
- Mutability as the defining constitutional principle.
- Obsidian-like responsiveness as a performance ambition.

The next investigation concerns the operating environment in which Mutable's resources and capabilities are experienced.

Phase IV must also introduce greater formal precision into the Architecture Atlas.

### 2. Continuing restrictions

Metamorphosis remains exclusively an architectural and specification undertaking.

All new deliverables must reside within the existing root-level `metamorphosis/` directory.

Do not:

- Modify the existing Mutable implementation.
- Write production code.
- Scaffold the reconstructed application.
- Install dependencies.
- Implement experimental prototypes.
- Create executable architectural tooling.
- Introduce implementation frameworks prematurely.

Clearly demarcated pseudocode, formal architectural definitions, declarative metadata, UML diagrams, interface descriptions and worked behavioural examples are permitted.

The existing Mutable implementation remains archaeological evidence rather than architectural authority.

Recover its accumulated wisdom without uncritically inheriting its implementation.

### 3. Transition towards formal architectural specification

The Architecture Atlas has developed into a useful hierarchical collection of architectural investigations.

However, as Metamorphosis progresses, we require greater formal precision.

The Atlas must increasingly become a specification from which implementation can proceed, rather than merely a collection of explanatory documents.

Continue supporting:

- Multiple architectural dimensions.
- Progressive architectural magnification.
- As-is, to-be and transition perspectives.
- Stable architectural identifiers.
- Architectural passports.
- Design Intent Records.
- Architecture Decision Records.
- Source reference anchors.
- Hierarchical specification maturity tracking.

Extend these mechanisms with:

- Formal entity definitions.
- Explicit relationship definitions.
- Architectural Witnesses.
- Bidirectional traceability.
- Formal UML modelling where appropriate.
- Visual UX anatomy diagrams.
- Explicit behavioural contracts.

Do not confuse formality with verbosity or architectural complexity.

The purpose of formalisation is to remove ambiguity and improve human comprehension.

### 4. Formal UML modelling

Use formal UML notation wherever it communicates architectural meaning more precisely than an ordinary flowchart.

Relevant diagram types include:

| Diagram | Principal purpose |
|---|---|
| Class diagram | Entities, attributes, operations and relationships |
| Component diagram | Architectural boundaries, dependencies and interfaces |
| Sequence diagram | Ordered interactions between participants |
| State machine | Lifecycle states and valid transitions |
| Activity diagram | Behavioural workflows and decisions |
| Object diagram | Concrete instances of an architectural model |
| Composite structure diagram | Internal composition and interaction |
| Deployment diagram | Execution and process boundaries, where relevant |
| Entity–relationship diagram | Logical and physical information structures |

Continue using Mermaid where suitable.

Where Mermaid cannot adequately express the required semantics, consider PlantUML-compatible notation, declarative relationship definitions or static SVG diagrams.

Do not install additional tooling.

Use explanatory flowcharts where they remain the clearest representation.

Do not attempt to model every function as a class or impose object-oriented implementation patterns merely because UML is being used.

### 5. Explicit relationship semantics

The relationships between architectural entities must no longer be represented predominantly by undifferentiated arrows.

Distinguish, where applicable:

- Association.
- Composition.
- Aggregation.
- Dependency.
- Generalisation.
- Interface realisation.
- Ownership.
- Containment.
- Reference.
- Placement.
- Hosting.
- Projection.
- Materialisation.
- Delegation.
- Synchronisation.
- Derivation.
- Capability provision.
- Lifecycle dependency.

Specify multiplicities and named relationship ends wherever they are meaningful and established.

For example:

- One resource may have multiple occurrences.
- A Window may host one or more presentation contexts, depending on its design.
- An Application Session may outlive an individual mounted presentation.
- A Block occurrence does not necessarily own its underlying Block.
- A Cell belongs to a particular text materialisation.

These examples are not all approved cardinality decisions. Investigate and qualify them accordingly.

Do not use UML composition merely to indicate that one concept is conceptually associated with another.

Composition must express meaningful ownership and lifecycle semantics.

### 6. Formal architectural entity definitions

Extend the architectural passport conventions to support formal entity definitions.

A substantial architectural entity should progressively acquire:

- Stable identifier.
- Name.
- Definition.
- Architectural category.
- Magnification level.
- Parent and constituent entities.
- Responsibility.
- Explicit non-responsibilities.
- Identity.
- Ownership.
- Lifetime.
- State.
- Attributes.
- Operations.
- Inputs and outputs.
- Preconditions.
- Postconditions.
- Invariants.
- Relationships.
- Cardinalities.
- Dependencies.
- Forbidden dependencies.
- Provided capabilities.
- Required capabilities.
- Mutability.
- Failure behaviour.
- Performance constraints.
- Architectural Witnesses.
- Verification scenarios.
- Decision status.

Use typed attributes and abstract operation signatures where these improve precision.

Such signatures are architectural specifications, not executable implementation code.

Do not invent attributes or operations merely to populate a template.

Where a field is not applicable, omit it or explicitly mark it as such.

Where a question remains unresolved, identify it as unresolved.

### 7. Formal relationship catalogue

Introduce a catalogue of significant architectural relationships.

Relationships should acquire stable identifiers where this provides useful traceability.

An illustrative declarative definition might resemble:

```yaml
relationship:
  id: REL-OCCURRENCE-BLOCK
  name: presents
  source: OCCURRENCE
  target: BLOCK

  cardinality:
    occurrences_per_block: "0..*"
    blocks_per_occurrence: "1"

  semantics:
    An occurrence presents a particular Block resource.

  constraints:
    - Does not imply ownership of Block content.
    - Does not require shared Cell instances.
    - Does not create a new semantic Block identity.

  lifecycle:
    Releasing an occurrence does not inherently delete its Block.

  status: proposed
```

This is an illustrative specification format, not a prescribed schema.

Investigate whether a concise declarative representation can complement the existing human-readable architectural passports.

The long-term ambition is for the Architecture Atlas to describe a coherent typed graph of architectural entities and relationships.

Its diagrams should be mutually consistent views of that architecture.

Do not build software to generate or navigate this graph during the current phase.

### 8. Introduce Architectural Witnesses

The existing source reference anchor catalogue is a particularly valuable achievement of Metamorphosis.

Extend it through the concept of an **Architectural Witness**.

A source reference anchor identifies a relevant location in the existing implementation.

An Architectural Witness explains how that location demonstrates, supports, qualifies or contradicts a particular architectural proposition.

Seek multiple complementary witnesses for substantial architectural entities wherever evidence is available.

Witness categories include:

| Witness type | Purpose |
|---|---|
| Definition | Where a concept or contract is declared |
| Implementation | Where behaviour is realised |
| Consumer | Where another component uses the capability |
| Integration | Where the capability participates in a larger workflow |
| Verification | Tests demonstrating expected behaviour |
| Historical | Earlier implementations or design discoveries |
| Performance | Measurements and optimisation evidence |
| Counterexample | Existing behaviour that violates a proposed principle |

For each witness, record:

- Stable witness identifier.
- Related architectural entities.
- Related architectural relationships.
- Related source reference anchors.
- Repository-relative file path.
- Relevant symbol or function.
- Line range where useful.
- Repository revision where available.
- Witness category.
- Observed behaviour.
- Architectural significance.
- Limitations of the evidence.
- Recommendation: preserve, reconsider, replace or investigate.

Do not require an arbitrary number of witnesses for every entity.

Where multiple meaningful examples exist, however, do not stop after identifying a single primary implementation.

For example, the architectural concept CELL might be illuminated by:

- Its historical imperative implementation.
- Its resident character representation.
- Its use as a standoff property boundary.
- Its consumption by the character renderer.
- Its role in geometry caching.
- Tests demonstrating identity or lifecycle behaviour.
- Historical performance investigations.

The objective is to recover architectural knowledge from several complementary perspectives.

### 9. Bidirectional architectural traceability

Establish navigable relationships between:

- Constitutional principles.
- Design Intent Records.
- Architecture Decision Records.
- Architectural entities.
- Architectural relationships.
- Operations.
- Behavioural contracts.
- UX surfaces.
- Architectural Witnesses.
- Source reference anchors.
- Verification requirements.

A human architect examining an architectural entity should be able to locate its relevant implementation evidence.

Conversely, a human examining a source reference anchor should be able to discover which architectural entities, behaviours and principles it illuminates.

Maintain this traceability within `metamorphosis/`.

Do not modify the original Mutable source files to insert architectural annotations.

Where useful, create reverse indexes within the documentation workspace.

### 10. Universal resource addressability

Phase III established that Mutable's logical workspace graph spans several physical storage authorities.

Introduce universal resource addressability as a cross-cutting architectural concern.

Investigate how meaningful resources can be identified, resolved, navigated to and presented independently of their physical storage or current hosting application.

Relevant resources include:

- Documents.
- Blocks.
- Entities.
- Mentions.
- Claims.
- Evidence references.
- Relationships.
- Dossiers.
- Trails.
- Waypoints.
- Spaces.
- Associated assets.

Consider the distinction between:

- Resource identity.
- Resource location.
- Resource reference.
- Presentation location.
- Host selection.
- Source passage location.
- Historical revision reference.

For example, a user following evidence attached to a Claim should be able to navigate to the relevant source material without the knowledge interface needing to understand the internal implementation of Flint.

Investigate how resource resolution and presentation requests interact with the desktop and application runtime.

Do not prematurely prescribe a universal URI syntax, resolver implementation or physical indexing strategy.

Detailed persistence and graph-query implications may be deferred to the appropriate later phase.

### 11. Visual UX anatomy diagrams

Introduce visual UX anatomy diagrams into the Architecture Atlas.

These should complement formal UML diagrams rather than replace them.

A visual UX anatomy diagram identifies the constituent interaction surfaces of an interface and connects them to their architectural responsibilities.

For example, a Pivot anatomy diagram might identify:

- Source Mention.
- Invocation anchor.
- Entity context.
- Claims region.
- Relationships region.
- Mentions region.
- Local binding controls.
- Editing actions.
- Disclosure controls.
- Focus and dismissal behaviour.

Each significant region should link to its relevant:

- Architectural entities.
- State ownership.
- Commands.
- Semantic operations.
- Input handlers.
- Capabilities.
- Lifecycle.
- Source Witnesses.

Apply this approach particularly to the desktop, windows, application hosts, command surfaces and input-sensitive components investigated during Phase IV.

Where existing screenshots are available, they may be annotated.

Otherwise, produce schematic wireframes or static diagrams.

Do not undertake a comprehensive visual redesign during this phase.

The purpose is architectural understanding and traceability, not final styling.

### 12. Desktop architecture

Investigate Mutable as a coherent desktop operating environment.

Recover the existing implementation of:

- Desktop view.
- Workspace context.
- Application discovery.
- Application registration.
- Application launching.
- Application switching.
- Window creation.
- Window presentation.
- Desktop-level navigation.
- Desktop-level commands.
- Workspace switching.
- Session restoration.
- Global overlays.
- Modal interactions.
- Notifications and transient surfaces, where present.

Determine which responsibilities belong to the desktop shell and which belong elsewhere.

Investigate whether the current desktop shell has accumulated feature-specific knowledge that should instead belong to applications, Blocks or shared infrastructure.

Produce an architectural decomposition of the desktop shell.

Do not assume that every identified responsibility requires a separate manager or service.

### 13. Window management

Undertake a detailed architectural investigation of window management.

Investigate:

- Window identity.
- Window registration.
- Window creation.
- Window destruction.
- Window geometry.
- Position.
- Size.
- Resizing.
- Movement.
- Stacking.
- Z-order.
- Focus.
- Focus history.
- Activation.
- Visibility.
- Minimisation.
- Maximisation.
- Restoration.
- Modal ownership.
- Parent–child window relationships.
- Window persistence.
- Resource release.

Distinguish a Window from the Application Session, resource or presentation it accommodates.

Determine which aspects of Window state are:

- Durable.
- Session-scoped.
- Transient.
- Derived.
- Presentation-specific.

Produce formal entity definitions and relationship diagrams.

Investigate the existing window manager through multiple Architectural Witnesses, including its definitions, consumers, tests and historical changes.

### 14. Window lifecycle and state machines

Produce formal state machines describing the relevant window lifecycles.

Investigate whether the following concerns constitute independent state dimensions:

- Existence.
- Visibility.
- Activation.
- Focus.
- Geometry.
- Mounting.
- Resource residency.
- Modal status.

Do not assume that all of these can be represented accurately through one linear state enumeration.

For example, a minimised Window may still exist, retain an Application Session and hold resource state while having no active mounted presentation.

Alternatively, a particular application may release its presentation entirely and reconstruct it on restoration.

Determine the required semantics rather than merely reproducing existing state flags.

Specify representative transitions, preconditions, effects and invalid transitions.

### 15. Application runtime

Investigate the architecture of applications independently of their visible windows.

Distinguish candidate concepts such as:

- Application definition.
- Application registration.
- Application capability.
- Application instance.
- Application session.
- Application activation.
- Application host.
- Mounted application presentation.
- Application-owned transient state.
- Application-independent resource state.

Determine whether all of these distinctions are necessary.

Investigate the lifecycle of:

- Application discovery.
- Registration.
- Lazy activation.
- Session creation.
- Presentation mounting.
- Presentation unmounting.
- Session retention.
- Suspension.
- Restoration.
- Deactivation.
- Resource release.

Apply the Principles of Locality, Latent Complexity and Architectural Economy.

An installed but inactive application should not impose unjustified ongoing costs.

A Block type must not require its associated specialist application to be mounted merely to render its intrinsic content.

### 16. Application independence and Block Sovereignty

Carry forward the approved Phase II decisions.

Investigate the relationship between application activation and Block registration.

In particular, determine:

- How Block rendering machinery becomes available.
- Whether registration currently depends on application activation.
- Which registrations are genuinely application-specific.
- Which capabilities can exist independently of their specialist application.
- How composite Blocks acquire their constituent renderers.
- How hosts discover supported Block types.
- What happens when a required capability is unavailable.

Use representative examples from:

- Flint.
- Scroll.
- Folio.
- Quill.
- CodeMirror Blocks.
- Spread Blocks.
- Portal Blocks.
- Other relevant applications and specialised Blocks.

Preserve the distinction between intrinsic Block behaviour and specialised application workflows.

There are no Flint Documents merely by virtue of Flint hosting them.

Do not require Flint to remain mounted invisibly so that Scroll or another application can access document capabilities.

Recover successful existing patterns and identify architectural coupling that Metamorphosis should remove.

### 17. Hosting architecture

Investigate the architectural meaning of a Host.

Distinguish:

- Window.
- Application.
- Application Session.
- Host.
- Presentation context.
- Resource.
- Block occurrence.
- Embedded component.
- Projection.
- Placement.

Investigate whether these concepts require separate identities or can be consolidated.

Model the relationships between them formally.

Consider representative scenarios:

- Opening a Document in Flint.
- Opening the same Document in Scroll.
- Embedding a Folio Document in another Document.
- Opening a Portal.
- Displaying a read-only search result.
- Hosting a CodeMirror Block.
- Transferring a Document presentation between hosts.
- Opening a specialised application for a resource.

Distinguish transferring an existing presentation from creating an additional occurrence of the same resource.

Investigate ownership, lifecycle and state preservation in both cases.

### 18. Capability provision and negotiation

Investigate how applications, hosts, Blocks and shared infrastructure provide and consume capabilities.

A capability might concern:

- Rendering.
- Editing.
- Selection.
- Semantic annotation.
- Search.
- Clipboard.
- Navigation.
- Resource resolution.
- Geometry.
- Persistence.
- Commands.
- Specialised tooling.
- AI-assisted operations.

Determine:

- Who provides a capability.
- Who consumes it.
- How availability is established.
- Whether availability can change.
- What happens when a capability is absent.
- Whether a fallback is appropriate.
- How capabilities are scoped.
- How conflicting capabilities are resolved.

Do not prematurely introduce a universal capability framework.

Investigate the simplest coherent contracts that satisfy the actual requirements.

Capability negotiation should not become an elaborate substitute for ordinary, explicit dependencies.

### 19. The universal but overridable input gateway

This is one of the principal investigations of Phase IV.

Mutable should possess a coherent mechanism for resolving input ownership across its desktop, applications, windows, Documents, Blocks and embedded components.

However, a universal input gateway must not become an omniscient dispatcher containing feature-specific knowledge of every application.

**Universality should reside in the input-resolution protocol, not in the gateway's knowledge of every possible consumer.**

Investigate:

- Keyboard input.
- Keyboard shortcuts.
- Text input.
- Composition and IME.
- Pointer input.
- Mouse input.
- Touch input.
- Drag and drop.
- Clipboard operations.
- Context menus.
- Command palettes.
- Application-specific gestures.
- Accessibility-related input.
- Native browser behaviour.

Determine which input categories require central coordination and which are best handled locally.

Do not assume that every browser event must pass through a single global dispatcher.

### 20. Input context and ownership

Investigate how input ownership is determined.

Relevant contextual information may include:

- Active workspace.
- Active Window.
- Active Application Session.
- Focused Host.
- Active Document.
- Focused Block occurrence.
- Focused embedded component.
- Current interaction mode.
- Current selection.
- Caret ownership.
- Modal state.
- Pointer capture.
- Composition state.

Distinguish:

- Visual focus.
- DOM focus.
- Logical focus.
- Command context.
- Selection ownership.
- Input ownership.
- Mutation authority.

These are related concerns but may not be identical.

For example, invoking Scry may transfer DOM focus to a search input while preserving a selection in the originating Text Block.

The architecture must be able to express such distinctions without requiring fragile application-specific exceptions.

### 21. Input precedence and override semantics

Investigate a coherent input-resolution protocol supporting:

- Accept.
- Decline.
- Delegate.
- Consume.
- Override.
- Preserve native behaviour.
- Resolve into a semantic command.

These are candidate outcomes rather than an approved enumeration.

Investigate precedence between:

- Operating environment.
- Modal surface.
- Window.
- Application.
- Host.
- Document.
- Block.
- Embedded component.
- Interaction mode.

Do not presume that a single fixed hierarchy resolves every input category.

For example:

- Text composition may require exclusive local ownership.
- An operating-environment shortcut may intentionally override a local shortcut.
- An embedded editor may consume navigation keys.
- A modal surface may temporarily prevent unrelated input.
- A Block may decline an input and allow its containing context to handle it.

Produce formal behavioural specifications for representative conflicts.

Identify which precedence rules require human approval.

### 22. Embedded editors

Give particular attention to embedded editors.

Investigate the existing CodeMirror integration, SVG text editing machinery and native standoff property editor.

Determine how embedded components:

- Acquire focus.
- Claim input.
- Release input.
- Handle keyboard shortcuts.
- Handle composition.
- Maintain local selection.
- Participate in Undo and Redo.
- Communicate logical operations.
- Avoid interference with their containing Document.
- Restore the surrounding editing context.

Recover multiple Architectural Witnesses.

The existing CodeMirror implementation may provide particularly useful evidence concerning independent editor state, reconciliation and scoped input ownership.

Do not assume that the CodeMirror architecture should become the universal editor architecture.

Recover its useful principles without unnecessarily inheriting its SDK-specific mechanisms.

### 23. Semantic intent and command infrastructure

Distinguish physical input from semantic intent.

The same logical operation may be initiated through:

- Keyboard shortcut.
- Menu.
- Toolbar.
- Context menu.
- Command palette.
- Contextual semantic interface.
- AI collaborator.
- Programmatic resource operation.

For example, creating a Claim or binding a Mention should not require separate domain implementations depending on how the operation was invoked.

Investigate the architectural distinction between:

- Input event.
- Gesture.
- Shortcut.
- Intent.
- Command.
- Operation.
- Mutation.
- Event notification.
- Query.

Determine which of these distinctions are useful and which would introduce unnecessary indirection.

The eventual architecture should allow common operations to be invoked through different interaction modalities while preserving consistent semantics.

### 24. Command contracts

Investigate the existing command infrastructure and propose the necessary characteristics of command contracts.

For representative commands, establish:

- Identity.
- Intent.
- Context.
- Required capabilities.
- Preconditions.
- Parameters.
- Target resource.
- Authorisation.
- Execution responsibility.
- Result.
- Failure behaviour.
- Mutation consequences.
- Undo and Redo implications.
- Provenance implications.
- Relevant UX entry points.

Distinguish commands that:

- Affect presentation only.
- Affect local interaction state.
- Navigate to a resource.
- Query knowledge.
- Mutate a Block.
- Mutate canonical semantic knowledge.
- Affect multiple resources.
- Perform workspace-level operations.

Do not assume that every small function or UI action must become a globally registered command.

### 25. Events and notifications

Investigate the existing event gateway and related communication mechanisms.

Distinguish:

- Requests to perform operations.
- Notifications that operations have occurred.
- Resource changes.
- Presentation invalidation.
- Lifecycle events.
- Focus changes.
- Capability changes.
- Semantic changes.

Investigate whether the existing architecture relies excessively on broad event broadcasting.

Consider:

- Subscription ownership.
- Subscription lifetime.
- Scope.
- Event ordering.
- Duplicate notifications.
- Re-entrant behaviour.
- Stale consumers.
- Resource release.
- Unrelated listeners.
- Error propagation.

Apply the Principle of Locality.

A local operation should not require unrelated applications or Documents to inspect notifications that cannot concern them.

Do not prematurely prescribe a particular event bus implementation.

### 26. Focus, selection and editing context preservation

Investigate the relationship between focus, selection and interaction context.

This is particularly important in Mutable because many semantic operations are initiated from selected text.

Consider:

- Selection of a text range.
- Invocation of Scry.
- Temporary transfer of focus.
- Preservation of the originating selection.
- Asynchronous entity discovery.
- Selection of a search result.
- Binding of the original text.
- Dismissal of Scry.
- Restoration of editing context.

Investigate what happens if, during the interaction:

- The originating Block changes.
- The originating Window closes.
- The user switches applications.
- The selection becomes invalid.
- The search response becomes stale.
- The referenced Entity is modified or retired.
- Another operation changes the resource.

Do not solve these problems by retaining unnecessary DOM references or permanently mounted editor instances.

Determine which contextual information is logically required and which is merely a presentation detail.

### 27. Architectural witness workflow: editor → Scry → editor

Use the transition from a Text Block into Scry and back as a principal end-to-end architectural witness.

Trace the workflow from its UX surface through:

1. Input ownership.
2. Invocation intent.
3. Command resolution.
4. Selection capture.
5. Context preservation.
6. Scry presentation.
7. Focus transfer.
8. Knowledge query.
9. Asynchronous response.
10. Entity selection.
11. Mention binding.
12. Local mutation authority.
13. Text–graph integration.
14. Presentation update.
15. Dismissal.
16. Focus and editing-context restoration.

For each stage, identify:

- Responsible architectural entity.
- Relevant state.
- State ownership.
- Inputs and outputs.
- Dependencies.
- Lifecycle.
- Failure behaviour.
- Source reference anchors.
- Architectural Witnesses.

Produce a formal sequence diagram and a corresponding visual UX anatomy diagram.

Identify where the existing implementation conforms to the proposed architectural principles and where it violates them.

This workflow should test the coherence of the architecture rather than merely illustrate it.

### 28. Additional architectural witness workflows

Investigate several complementary workflows to avoid designing the interaction infrastructure around Scry alone.

#### A. Embedded CodeMirror editor

A user enters a CodeMirror Block, performs text editing and navigation, then returns to the surrounding Document.

Investigate input ownership, local editing, shortcut conflicts, composition, Undo and context restoration.

#### B. Pivot invocation

A user invokes the Pivot from a Mention, creates or modifies a Claim, dismisses the panel and resumes reading.

Investigate local presentation, canonical knowledge mutation, focus, contextual commands and provenance.

#### C. Application switching

A user switches between Flint and Scroll while the same resource is represented in both.

Investigate resource identity, session state, presentation lifecycle and unnecessary application dependencies.

#### D. Resource navigation

A user follows a Claim evidence reference from CARDex to a source passage.

Investigate universal resource addressability, resource resolution, host selection, navigation and source highlighting.

Distinguish currently implemented behaviour from desired behaviour.

#### E. Window minimisation and restoration

A user minimises an application Window and subsequently restores it.

Investigate which state must remain resident, which presentation machinery can be released and which resources must be rematerialised.

#### F. AI-assisted mutation

An AI collaborator proposes or performs an authorised change to a Document while a human is editing it.

Investigate semantic intent, capability scope, revision validation, local mutation authority, provenance and presentation update.

Do not introduce distributed collaborative editing machinery.

### 29. Undo and Redo boundaries

Investigate the architectural ownership of Undo and Redo without attempting to complete the detailed text mutation history specification.

Consider:

- Text editing history.
- Block structural history.
- Document history.
- Semantic operation history.
- Application presentation history.
- Embedded editor history.
- Workspace-level operations.
- AI-authored operations.

Determine how the input gateway and command infrastructure resolve an Undo or Redo request to the appropriate history context.

For example, pressing Undo within a focused CodeMirror Block should not necessarily undo an unrelated operation elsewhere in the Document.

Distinguish local interaction history from authoritative resource mutation history.

Record questions requiring later investigation during the dedicated resource mutation and history phase.

### 30. Local authority and AI participation

Carry forward the approved local-first collaboration model.

Investigate how locally authorised AI operations might enter the same logical command or resource operation infrastructure used by human-facing interfaces.

An AI collaborator should not need to simulate keyboard input or manipulate DOM elements in order to perform an authorised semantic operation.

Investigate:

- Capability scope.
- Resource scope.
- Authorisation.
- Revocation.
- Human approval.
- Revision validation.
- Stale proposals.
- Attribution.
- Provenance.
- Undo.
- Recovery.

Distinguish suggestion, delegated execution and accepted mutation.

Do not allow optional AI collaboration to dictate the architecture of ordinary human interaction.

### 31. Performance and application residency

Mutable aspires to Obsidian-like local-first responsiveness for block-based document editing.

Investigate the performance consequences of the desktop and application runtime.

Consider:

- Application startup.
- Lazy activation.
- Window creation.
- Application switching.
- Resource opening.
- Focus resolution.
- Input dispatch.
- Command resolution.
- Subscription overhead.
- Hidden applications.
- Minimised windows.
- Unmounted presentations.
- Retained sessions.
- Resource release.
- Background work.

Determine which capabilities must be available immediately and which can remain latent.

Investigate whether current architecture retains unnecessary mounted applications, reactive subscriptions, event listeners or resource materialisations.

Do not confuse postponing unnecessary work with eliminating unnecessary dependencies.

### 32. The interaction hot path

Produce a detailed architectural map of the latency-critical path from user input to visible response.

Investigate:

- Native input reception.
- Input ownership resolution.
- Intent resolution.
- Command dispatch where required.
- Local operation execution.
- Authoritative state update.
- Necessary annotation maintenance.
- Necessary presentation update.
- Deferred consequences.

Identify which stages are genuinely required for:

- Ordinary character insertion.
- Caret movement.
- Selection.
- Opening a contextual semantic interface.
- Switching applications.
- Moving or resizing a Window.

Do not force ordinary text insertion through unnecessary global command, event or capability machinery.

The architecture must permit efficient local fast paths while preserving coherent semantics.

Distinguish architectural requirements from candidate optimisation strategies.

### 33. Performance evidence plan

Extend the verification plan with future workloads covering:

- Cold desktop startup.
- Opening an ordinary Document.
- Launching an inactive application.
- Switching between resident applications.
- Opening multiple Windows.
- Moving and resizing Windows.
- Typing with unrelated applications installed.
- Typing with unrelated applications active.
- Typing with unrelated Windows minimised.
- Invoking and dismissing Scry.
- Invoking and dismissing the Pivot.
- Entering and leaving an embedded editor.
- Releasing application resources.
- Restoring a previous session.

Recover historical measurements where available.

Identify comparative Obsidian workloads where meaningful.

Do not invent measurements or quantitative targets.

Do not implement or execute new benchmark tooling during this phase.

### 34. Formal diagram requirements

Produce a coordinated set of formal and explanatory diagrams.

#### Structural and component diagrams

- Desktop shell decomposition.
- Application runtime decomposition.
- Window management decomposition.
- Application, Session, Window and Host relationships.
- Resource, occurrence and presentation relationships.
- Block registration and capability provision.
- Input infrastructure dependencies.
- Command and operation boundaries.

#### Class and relationship diagrams

- Desktop architectural entities.
- Window identity and state.
- Application definition and Session.
- Host and presentation context.
- Capability relationships.
- Input context.
- Command context.
- Resource addressability.

Include explicit relationship semantics and cardinalities where established.

#### State machines

- Window lifecycle.
- Application Session lifecycle.
- Presentation mounting and release.
- Input ownership.
- Focus transfer and restoration.
- Embedded editor activation.
- Modal interaction.
- Resource navigation.

#### Sequence diagrams

- Application launch.
- Application switching.
- Window minimisation and restoration.
- Editor → Scry → editor.
- Pivot invocation and semantic mutation.
- Embedded CodeMirror interaction.
- Resource navigation from CARDex.
- Block rendering in different hosts.
- AI-assisted local mutation.

#### Visual UX anatomy diagrams

- Desktop.
- Managed Window.
- Application Host.
- Contextual command surface.
- Scry.
- Pivot.
- Embedded editor.
- Representative resource navigation surface.

#### Performance diagrams

- Interaction hot path.
- Application activation.
- Resource residency.
- Subscription lifetimes.
- Deferred and unnecessary work.
- Locality of input processing.

Provide links between diagrams at different magnification levels.

Identify whether each diagram describes observed architecture, proposed architecture or an unresolved hypothesis.

### 35. Specification maturity and architectural coverage

Continue expanding the hierarchical coverage ledger.

Desktop and interaction infrastructure should be decomposable into significant architectural entities and operations.

For example:

```text
Desktop infrastructure
├── Desktop shell
├── Window management
│   ├── Identity
│   ├── Geometry
│   ├── Focus
│   ├── Stacking
│   ├── Visibility
│   ├── Lifecycle
│   └── Restoration
├── Application runtime
│   ├── Registration
│   ├── Activation
│   ├── Session
│   ├── Hosting
│   └── Resource release
└── Interaction infrastructure
    ├── Input ownership
    ├── Input precedence
    ├── Focus context
    ├── Selection context
    ├── Commands
    ├── Events
    ├── Embedded editors
    └── Resource navigation
```

This is an illustrative decomposition.

Do not mark a specification as complete merely because a diagram or passport exists.

A mature specification should adequately establish responsibilities, relationships, behaviour, ownership, constraints, failure conditions and verification requirements.

### 36. Cross-phase architectural reconciliation

Phase IV must remain consistent with the findings of Phases I–III.

In particular:

- Cells have no durable identity on disk.
- Cell collections need not be shared across Block occurrences.
- Synchronisation should occur at the resource level.
- Blocks encapsulate intrinsic behaviour and presentation.
- Applications need not provide equivalent specialist tooling.
- Flint is a general-purpose document manager.
- The knowledge graph logically represents the workspace.
- Knowledge and source material retain distinct authorities.
- Mutable is local-first.
- Human collaboration is primarily asynchronous.
- Optional live AI participation must remain compatible with local authority.
- Mutability remains a defining constitutional principle.
- Ordinary editing should remain lightweight.

Where Phase IV exposes contradictions or weaknesses in earlier specifications, document them explicitly.

Do not silently rewrite approved architectural decisions.

Propose amendments for human review.

### 37. Phase IV deliverables

Produce or update the following within `metamorphosis/`:

1. Formal architectural modelling conventions.
2. Formal entity definition conventions.
3. Architectural relationship catalogue.
4. Architectural Witness conventions and initial catalogue.
5. Bidirectional source traceability indexes.
6. Desktop architecture specification.
7. Window management specification.
8. Window lifecycle models.
9. Application runtime specification.
10. Application and Block registration investigation.
11. Hosting architecture specification.
12. Capability provision investigation.
13. Universal input gateway investigation.
14. Input ownership and precedence specifications.
15. Embedded editor investigation.
16. Command infrastructure specification.
17. Event and notification investigation.
18. Focus and selection context specification.
19. Universal resource addressability investigation.
20. Representative end-to-end architectural witness workflows.
21. Visual UX anatomy diagrams.
22. Interaction hot path specification.
23. Updated performance evidence plan.
24. Expanded architectural passports.
25. Updated source reference anchors.
26. Updated hierarchical specification maturity ledger.
27. Updated architectural question register.
28. Revised investigation programme.

Integrate these deliverables into the established documentation hierarchy.

Avoid unnecessary parallel documentation structures and duplication.

### 38. Documentation verification

Before completing Phase IV, verify the internal coherence of the documentation.

Check, using existing available facilities where appropriate:

- Relative links.
- Heading fragments.
- Stable architectural identifiers.
- Relationship references.
- Source anchor references.
- Witness references.
- Diagram consistency.
- Diagram renderability.
- Entity definition consistency.
- Decision status consistency.
- Navigation from the Atlas index.
- Reachability of significant deliverables.

Identify contradictions between different architectural views of the same entity.

Do not create executable verification tooling.

Report which checks were actually performed and which could not be performed.

### 39. Phase IV report

Conclude with:

`metamorphosis/progress/phase-reports/PHASE_04_DESKTOP_RUNTIME_AND_INTERACTION_REPORT.md`

The report must include:

- Executive summary.
- Principal architectural discoveries.
- Formal modelling improvements.
- Representative UML diagrams.
- Significant entity and relationship definitions.
- Desktop and Window findings.
- Application lifecycle findings.
- Block hosting findings.
- Input ownership findings.
- Command infrastructure findings.
- Resource addressability findings.
- Architectural Witness examples.
- Representative end-to-end workflows.
- Performance implications.
- Existing architectural patterns worth preserving.
- Existing architectural patterns requiring reconsideration.
- Contradictions and uncertainties.
- Questions requiring human decisions.
- Documentation verification results.
- Links to principal deliverables.
- Recommended reading order.
- Proposed scope of Phase V.

Provide a concise human-readable overview before detailed findings.

Do not bury important architectural discoveries beneath exhaustive inventories.

### 40. Stop condition

Upon completing Phase IV, stop and submit the findings for human architectural review.

Do not commence Phase V automatically.

Do not commence implementation.

Phase V is provisionally intended to investigate the detailed mechanics of the core standoff property text editor, including text representation, Cells, SPANs, annotation boundaries, character mutation, selection, geometry and efficient incremental rendering.

The formal modelling and Architectural Witness conventions established during Phase IV should provide the foundation for that considerably more fine-grained investigation.

**Project Metamorphosis**

*Preserve the identity. Transform the architecture.*

## Glossary

- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Registration](../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
