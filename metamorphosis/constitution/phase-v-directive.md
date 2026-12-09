# Project Metamorphosis
## Phase V — Core Text, Cell and Standoff Mechanics

### 1. Authorisation and review outcome

The human architect approves the supplementary Folio investigation and authorises Phase V of Project Metamorphosis.

Record the approval in the appropriate architectural records.

Carry forward the approved architectural directions concerning:

- Cell identity and lifetime.
- Block Sovereignty.
- Resource Independence.
- Representational Independence.
- Local Authority.
- Mutability.
- Locality.
- Latent Complexity.
- Architectural Economy.
- Human Legibility.
- Local-first Responsiveness.
- Capability Before Choreography.
- Dossier as an authorable research environment.
- Dialectic as a presentation-independent collaboration protocol.
- MutaQL as a portable semantic query representation.
- Folio as a source correspondence and semantic reading environment.

Phase V remains an architectural and specification undertaking.

No implementation of the reconstructed Mutable is authorised.

---

### 2. Objective

Phase V descends into the microarchitecture of Mutable's core text editor.

The objective is to establish a precise, economical and human-readable specification of the machinery through which Mutable represents, edits, annotates and renders text.

Investigate the complete operational relationship between:

- Text.
- Blocks.
- Cells.
- DOM SPANs.
- Carets.
- Selections.
- Standoff properties.
- Annotation boundaries.
- Text mutations.
- Geometry.
- SVG annotation rendering.
- Source-linked passages.
- Semantic validity.
- Independent resource occurrences.

The central architectural question is:

**How can Mutable preserve the expressive power and operational efficiency of the original Speedy standoff editor while establishing cleaner responsibilities, stronger contracts, independent representations and reliable mutation semantics?**

This phase should produce substantially more granular specifications than the preceding macroarchitectural investigations.

We are now interested in individual operations, algorithms, invariants, object lifetimes and the precise consequences of mutations.

---

### 3. Architectural archaeology — recover the strengths of Speedy

Investigate multiple generations of the editor architecture.

Include, where available:

- The academic Codex implementation in `codex.netcore-master/`.
- The original Speedy editor.
- `editor-new-2.js`.
- Other historical Speedy editor generations.
- The imperative Cell-based editor.
- The current Mutable implementation.
- Current text materialisation and rendering infrastructure.
- CodeMirror integration.
- Relevant historical tests, investigations and performance reports.

Carry forward the findings from:

- `archaeology/academic-speedy.md`.
- Phase III-B Academic Codex Archaeology.
- Phase II Identity, Ownership and Ontology.
- Phase IV Desktop Runtime and Interaction.
- The Folio source correspondence investigation.

Trace actual implementations rather than inferring architectural behaviour from filenames, comments or historical descriptions alone.

Where multiple historical files appear to implement similar functionality, establish their actual relationships, usage and differences where evidence permits.

For significant operations, identify multiple Architectural Witnesses, including:

- Original implementation.
- Subsequent implementation.
- Current implementation.
- Consumer or integration.
- Tests.
- Performance evidence.
- Counterexamples or known shortcomings.

Provide precise repository, file, symbol and line anchors.

Distinguish independently verified source observations from findings inherited from previous reports.

The original Speedy implementation is not automatically authoritative, but neither should its successful architectural ideas be discarded merely because the implementation is old or imperative.

---

### 4. Foundational Cell semantics

The human architect has previously established the following non-negotiable distinction:

**A Cell has no durable on-disk identity.**

A Cell is a resident object representing an individual character instance within a materialised text representation.

Investigate and formally specify:

- Cell creation.
- Cell lifetime.
- Cell ownership.
- Cell ordering.
- Neighbour relationships.
- Cell-to-SPAN correspondence.
- Cell-to-text correspondence.
- Cell-to-standoff-boundary correspondence.
- Cell retirement.
- Cell reuse, if justified.
- Cell behaviour during text mutation.
- Cell behaviour during materialisation and release.

Do not introduce persistent Cell identifiers into the durable document model.

Do not require independently mounted occurrences of the same Block to share Cell objects.

A Block is the logical unit of content and synchronisation. Cells belong to resident text materialisations.

Different compatible occurrences may maintain their own Cells and DOM representations.

Sharing a resident Cell sequence may be considered an implementation optimisation where appropriate, but must not become a universal architectural requirement.

A read-only HTML, SVG or other lightweight representation need not instantiate Cells at all.

---

### 5. Character and coordinate semantics

Resolve, or precisely formulate for human decision, the coordinate conventions used by Mutable.

Investigate the distinctions between:

- UTF-16 code units.
- Unicode code points.
- Grapheme clusters.
- User-perceived characters.
- Resident Cells.
- Durable text offsets.
- DOM selection offsets.
- External source offsets.
- OCR coordinate conventions.

Use worked examples containing:

- Ordinary Latin text.
- Non-BMP characters.
- Combining marks.
- Emoji sequences.
- Right-to-left text.
- Multilingual scholarly material.

At minimum, examine the string:

`A😀é`

Establish how each relevant coordinate convention represents this string.

Investigate:

- What constitutes one Cell.
- What constitutes one editable character.
- Which boundaries are valid for mutation.
- How durable standoff offsets are expressed.
- How external coordinates are converted.
- How invalid or ambiguous boundaries are handled.
- How selections avoid corrupting surrogate pairs or combining sequences.

Do not conflate a Unicode storage unit with a user-perceived editing unit.

The Folio investigation has established that existing PDF and OCR integrations use different offset conventions. Carry this requirement into the editor specification.

Provide explicit conversion contracts and representative verification cases.

---

### 6. Text materialisation

Investigate how durable Block content becomes a resident editable text representation.

Distinguish:

- Durable text.
- Resident text materialisation.
- Cell sequence.
- DOM representation.
- Standoff property materialisation.
- Selection state.
- Caret state.
- Geometry cache.
- Rendered annotation decorations.

Specify:

- Materialisation inputs.
- Materialisation outputs.
- Ownership.
- Lifetime.
- Required invariants.
- Release conditions.
- Reconstruction conditions.
- Behaviour when the same Block is presented in multiple occurrences.

Investigate whether existing imperative materialisation techniques can be retained while avoiding unnecessary reactive work.

Do not assume that every character requires its own reactive signal, subscription or independently managed lifecycle.

Establish the minimum machinery required to support efficient character-level editing and overlapping annotations.

---

### 7. Cell and SPAN architecture

Investigate the relationship between Cells and DOM SPANs in detail.

Recover the reasoning and implementation techniques from the original Speedy editor.

Examine:

- Direct references between Cells and SPANs.
- Character ordering.
- Neighbour navigation.
- Boundary references.
- Cached geometry.
- DOM insertion.
- DOM removal.
- Incremental text mutation.
- Annotation rendering.
- Selection resolution.

Investigate whether the original editor's direct access to character SPANs can be preserved without making the DOM the authoritative durable text model.

Distinguish:

- Logical character identity during a resident lifetime.
- DOM node identity.
- Durable text coordinates.
- Presentation geometry.

Investigate how a Cell may relate to one or more presentation elements where necessary.

Avoid introducing unnecessary lookups, intermediate wrappers or global registries into ordinary character operations.

Where direct object references provide clear ownership and efficient access, investigate their use.

---

### 8. Standoff property architecture

Produce a precise architectural model of standoff properties.

Investigate:

- Property identity.
- Property type.
- Property attributes.
- Property value.
- Start boundary.
- End boundary.
- Point annotations.
- Range annotations.
- Overlapping annotations.
- Nested annotations.
- Coincident annotations.
- Discontinuous annotations, where supported or proposed.
- Cross-Block annotations.
- Property lifecycle.
- Property materialisation.
- Property rendering.

Distinguish the durable representation of a property from its resident endpoint references and visual decorations.

Investigate whether endpoint-to-property references and property-to-endpoint references should be maintained bidirectionally.

Recover the original Speedy boundary management techniques.

Determine which operations can be performed using local endpoint information and which genuinely require broader range inspection.

Do not assume that every character mutation requires enumeration of the entire standoff property collection.

Investigate whether properties with unchanged endpoints may nevertheless require layout, semantic or visual invalidation.

---

### 9. Boundary semantics and affinity

Establish precise annotation boundary behaviour.

Investigate:

- Inclusive versus exclusive boundaries.
- Half-open durable ranges.
- Conversion to resident endpoint references.
- Boundary affinity.
- Insertion before a range.
- Insertion at its start.
- Insertion inside a range.
- Insertion at its end.
- Insertion after a range.
- Point annotations.
- Empty ranges.
- Deletion of a boundary character.
- Deletion of an entire annotated range.
- Replacement of annotated material.
- Annotation splitting.
- Annotation retirement.

Do not presume that all annotation types have identical mutation semantics.

For example, a formatting annotation, an Entity Mention, a linguistic token, a source correspondence and an editorial note may require different policies when their underlying text changes.

Investigate a small, comprehensible vocabulary of boundary and mutation policies rather than introducing arbitrary per-property implementation complexity.

Provide explicit before-and-after examples.

For every proposed policy, establish:

- What changes.
- What remains unchanged.
- Which owner determines the outcome.
- Whether the property remains structurally valid.
- Whether its semantic interpretation requires review.
- What happens to its provenance.

---

### 10. Core editor operations

Investigate and specify the following operations individually:

- Insert character.
- Insert text.
- Delete character.
- Delete range.
- Backspace.
- Forward delete.
- Replace range.
- Paste text.
- Paste structured content.
- Split Text Block.
- Merge Text Blocks.
- Move text.
- Move Block.
- Create standoff property.
- Remove standoff property.
- Change property boundary.
- Change property attributes.
- Create point annotation.
- Restore previously deleted material.

For each operation, provide a formal operation contract containing:

1. Purpose.
2. Authoritative owner.
3. Inputs.
4. Preconditions.
5. Relevant state.
6. Algorithm or pseudocode.
7. Affected objects.
8. Objects that remain untouched.
9. Postconditions.
10. Annotation consequences.
11. Selection and caret consequences.
12. Geometry consequences.
13. Semantic consequences.
14. History and Undo implications.
15. Notifications or invalidations.
16. Failure and recovery behaviour.
17. Complexity considerations.
18. Architectural Witnesses.
19. Verification scenarios.

The level of detail should be sufficient for a future implementation agent to implement the operation without inventing its essential semantics.

Do not prescribe unnecessary classes or services merely to express an operation.

Prefer concise, readable pseudocode with clearly defined responsibilities.

---

### 11. Worked mutation traces

Produce visual and textual traces of representative mutations.

At minimum, include:

#### A. Character insertion inside an annotation

Show:

- Original text.
- Original Cells.
- Original SPANs.
- Original annotation endpoints.
- Inserted Cell.
- Neighbour changes.
- Resulting endpoints.
- Geometry invalidation.
- Resulting caret.

#### B. Deletion of an annotation boundary

Show the different outcomes permitted by the relevant boundary policy.

#### C. Deletion of an entire annotated passage

Distinguish retirement, preservation as historical evidence and any Ghost Block behaviour.

#### D. Overlapping annotations

Use at least two partially overlapping annotations and one nested annotation.

Demonstrate how a local mutation affects each independently.

#### E. Block splitting

Split a Text Block through an annotated passage.

Investigate cross-Block property semantics, source references and resulting ownership.

#### F. Block merging

Merge two Blocks containing overlapping or adjacent semantic material.

#### G. Structured replacement

Replace a selected passage with material containing its own standoff annotations.

#### H. Independent occurrences

Edit a Block in one occurrence while another compatible occurrence displays the same logical content using an independent materialisation.

#### I. Source-linked editorial correction

Correct OCR text while preserving the original source and historical correspondence.

#### J. Linguistic annotation invalidation

Change text underlying a previously generated linguistic token or dependency annotation.

Distinguish structural survival from analytical validity.

For these examples, show actual character-level structures rather than relying exclusively on abstract prose.

---

### 12. Caret and selection architecture

Investigate the complete relationship between browser selection and Mutable's logical selection model.

Recover relevant techniques from the original Speedy editor.

Distinguish:

- Native DOM selection.
- Logical caret.
- Logical range.
- Selection direction.
- Anchor and focus.
- Block-local selection.
- Cross-Block selection.
- Temporary Range.
- Semantic selection.
- Selection belonging to a particular occurrence.

Investigate:

- Selection-to-Cell resolution.
- Cell-to-selection resolution.
- Empty Blocks.
- Block boundaries.
- Line boundaries.
- Wrapped text.
- Forward and backward selections.
- Selection preservation through mutation.
- Selection restoration after contextual tools.
- Selection transfer to Scry.
- Selection invalidation.
- Selection across embedded specialist Blocks.

Carry forward Phase IV's distinction between DOM focus, logical focus, input ownership, selection and mutation authority.

Do not require global application state to participate in every local caret movement.

---

### 13. Input, composition and ordinary typing

Investigate the editor's ordinary input path.

Include:

- Keyboard input.
- Native `beforeinput` and `input` events.
- Composition events.
- IME input.
- Dead keys.
- Unicode input.
- Paste.
- Drag and drop.
- Keyboard navigation.
- Browser selection changes.
- Accessibility considerations.

Distinguish provisional composition from accepted text mutation.

Investigate how an IME composition interacts with:

- Resident Cells.
- DOM SPANs.
- Standoff boundaries.
- Selection.
- Undo.
- Source correspondence.
- Other occurrences.

Ordinary text insertion should not be forced through an unnecessarily elaborate global command or event-dispatch architecture.

Preserve local mutation authority and the editor fast path.

Investigate where native browser behaviour can be retained and where Mutable requires explicit intervention.

---

### 14. Geometry architecture

Recover the geometry caching and offset-management techniques of the original Speedy editor.

Investigate:

- Cell geometry.
- SPAN geometry.
- Block geometry.
- Container geometry.
- Previous geometry.
- Current geometry.
- Coordinate spaces.
- Line wrapping.
- Scrolling.
- Zooming.
- Transforms.
- Geometry invalidation.
- Geometry measurement.
- Geometry cache lifetime.

Distinguish:

- Document-local coordinates.
- Block-local coordinates.
- Container-local coordinates.
- Viewport coordinates.
- Canvas coordinates.
- SVG coordinates.
- External source coordinates.

Investigate the minimum geometry information necessary for annotation rendering and spatial interactions.

Avoid repeated DOM measurement when valid cached geometry is already available.

Investigate batching geometry reads and separating them from DOM writes where appropriate.

Do not assume that unchanged annotation endpoints imply unchanged interior geometry.

A wrapped annotation may require visual updates even when its first and last characters remain unchanged.

Conversely, an unrelated text mutation should not automatically invalidate every geometry record in the workspace.

---

### 15. SVG annotation rendering

Investigate the original Speedy SVG rendering architecture and subsequent implementations.

Include:

- Underlines.
- Highlights.
- Multi-line ranges.
- Overlapping decorations.
- Point annotations.
- Semantic connections.
- Boundary markers.
- Hover effects.
- Selection effects.
- Annotation visibility.
- Decoration layering.

Investigate how annotation renderers consume cached geometry.

Distinguish semantic annotation state from rendered SVG elements.

Specify:

- Renderer inputs.
- Coordinate assumptions.
- Decoration ownership.
- Invalidation conditions.
- Update conditions.
- Release conditions.

Investigate whether renderers can accept a suitable geometry abstraction rather than requiring direct access to Cell objects.

This is relevant to:

- Native editable representations.
- Read-only HTML representations.
- SVG text representations.
- Lightweight document proxies.
- Scroll level-of-detail representations.
- Graph nodes containing native Blocks.

Preserve the ability to render overlapping annotations without introducing nested markup constraints.

Detailed rendering optimisation and level-of-detail implementation may be deferred to the later rendering phase, but establish the necessary architectural contracts now.

---

### 16. Distinct invalidation semantics

Investigate whether the editor requires explicit distinctions between different kinds of invalidation.

Potential categories include:

- Text invalidation.
- Boundary invalidation.
- Structural invalidation.
- Layout invalidation.
- Decoration invalidation.
- Viewport invalidation.
- Semantic invalidation.
- Source correspondence invalidation.

These are candidate distinctions, not an instruction to create eight separate services.

Determine which invalidations are required for correctness, which may be deferred and which can be avoided entirely.

For each core operation, identify the smallest affected scope.

Distinguish:

- Synchronous correctness work.
- Deferred derived work.
- Optional presentation work.
- Expensive analytical work requiring explicit scheduling or invocation.

Avoid broad invalidation followed by debouncing as a substitute for genuine locality.

---

### 17. Folio source correspondence and text mutation

Carry forward the approved Folio source correspondence investigation.

Investigate how ordinary text mutation affects:

- Versioned native passage references.
- Source region correspondence.
- Reviewed alignments.
- Captured evidence.
- Historical citations.
- Competing transcriptions.
- Translations.
- Editorial corrections.
- Re-extraction candidates.

Distinguish at least:

1. Structural validity — whether a reference resolves.
2. Textual validity — whether the referenced wording remains consistent with its proof.
3. Semantic validity — whether the asserted correspondence or interpretation remains justified.

These distinctions must not be collapsed into a single valid/invalid flag without adequate justification.

Investigate how a local edit can record or expose the need for correspondence review without performing expensive scholarly reconciliation during ordinary typing.

The original source capture must remain unchanged.

A historical citation must remain interpretable even when the current editable counterpart diverges from it.

Investigate how splitting, merging, moving or replacing Blocks affects source-linked passages.

Use the proposed FV01–FV04 Folio acceptance cases as cross-system architectural witnesses.

---

### 18. Semantic validity and annotation survival

Generalise the preceding validity investigation to other standoff properties.

Consider:

- Entity Mentions.
- Linguistic tokens.
- Part-of-speech annotations.
- Dependency annotations.
- Claim evidence.
- Gloss annotations.
- Editorial notes.
- Source correspondences.
- Formatting properties.

An annotation can remain structurally well-formed while its interpretation becomes stale or disputed.

For example, changing the text of an Entity Mention may leave its range intact while undermining the identification of its referent.

Investigate the appropriate mutation policies and review requirements.

Do not silently reinterpret scholarly annotations merely because their boundaries remain valid.

Do not impose expensive semantic analysis on every keystroke.

---

### 19. Ghost Blocks and deleted material

Investigate the implications of the existing Ghost Block design for core editor operations.

Distinguish:

- Ordinary deletion.
- Undo history.
- Historical evidence preservation.
- Explicit preservation of deleted material as a Ghost Block.
- Persistent references to removed passages.

Investigate:

- What is preserved.
- Which annotations are cloned or retained.
- How identities and provenance are handled.
- How the original deletion location is represented.
- How restoration affects existing content.
- What happens when the original anchor is removed.

Do not make Ghost Block creation a mandatory consequence of every deletion.

Investigate the minimum editor contracts necessary to support this capability.

Detailed Ghost Block presentation and Material Grammar may be specified in the later composition phase.

---

### 20. Independent occurrences and synchronisation boundaries

Investigate the consequences of editing a Block that is presented in more than one occurrence.

Carry forward the approved distinction between:

- Logical Block content.
- Authoritative mutation.
- Resident text materialisation.
- Local Cells.
- Local DOM SPANs.
- Local selection.
- Local geometry.
- Local presentation.

Specify what information an accepted text mutation must make available to other interested occurrences.

Investigate how an occurrence can:

- Apply a compatible incremental change.
- Reconcile its local representation.
- Detect a stale revision.
- Rebuild its representation where necessary.
- Preserve or qualify its selection.
- Release its subscriptions when no longer mounted.

Do not require shared resident Cells.

Do not introduce distributed collaborative editing protocols merely to synchronise local occurrences.

Mutable is local-first. Its baseline collaboration model does not require Google Docs-style distributed character editing.

Detailed mutation propagation, transaction boundaries, history and synchronisation contracts belong principally to Phase VI.

Phase V should establish the core operation semantics upon which those contracts depend.

---

### 21. Specialist editor integration

Investigate the existing CodeMirror integration and other relevant specialist text representations.

Determine:

- Which editor capabilities are genuinely shared.
- Which are specific to native Cell-based materialisation.
- How a specialist editor resolves logical text coordinates.
- How it represents selection.
- How it admits accepted mutations.
- How it handles composition.
- How it preserves standoff semantics.
- How it reconciles changes from another occurrence.

Do not require CodeMirror or another specialist editor to reproduce the native Cell/SPAN implementation internally.

Preserve logical Block authority and representation-independent contracts.

Consider Quill and SVG text editing where they provide relevant Architectural Witnesses.

---

### 22. Performance and complexity

Performance is a foundational architectural requirement.

For each core editor operation, investigate the factors that determine its cost.

Relevant variables may include:

- Number of inserted or deleted characters.
- Number of affected Cells.
- Number of affected annotation boundaries.
- Number of overlapping annotations.
- Number of affected Blocks.
- Number of mounted occurrences.
- Number of affected layout lines.
- Number of relevant rendered decorations.

Distinguish these from unrelated quantities such as:

- Total workspace size.
- Number of unopened Documents.
- Number of unrelated Entities.
- Number of inactive applications.
- Number of unmounted semantic viewers.
- Number of unrelated Folio source assets.
- Number of unrelated Dossier instruments.

The ordinary editing cost should be governed primarily by affected material.

Investigate historical performance evidence where available.

Do not invent benchmark results.

Clearly distinguish:

- Measured historical performance.
- Static complexity analysis.
- Expected behaviour.
- Proposed future performance targets.
- Unverified assumptions.

Produce a workload matrix for future verification.

Include:

- Long Documents.
- Dense overlapping annotations.
- Repeated character insertion.
- Large paste operations.
- Boundary deletion.
- Block splitting and merging.
- Multiple independent occurrences.
- Unicode and IME composition.
- Source-linked passages.
- Unopened workspace resources.
- Geometry changes without text changes.

Identify what should be counted or measured, including DOM reads, DOM writes, property enumeration, allocations, notifications and unnecessary materialisation.

---

### 23. Human-readable implementation architecture

The eventual reconstructed code must be understandable by a human developer.

Apply the established principles of Human Legibility and Architectural Economy.

Prefer:

- Small, well-defined functions.
- Explicit inputs and outputs.
- Clear ownership.
- Objects with coherent responsibilities.
- Direct and understandable control flow.
- Narrow contracts.
- Local reasoning.
- Meaningful names.
- Well-defined extension points.

Avoid:

- Byzantine chains of indirection.
- Unnecessary managers.
- Universal dispatch mechanisms.
- Excessive registries.
- Deep inheritance hierarchies.
- Hidden dependencies.
- Global mutable state without clear authority.
- Excessive reactive machinery.
- Classes introduced solely to mirror conceptual ontology entities.

For each proposed runtime object, explain why it needs independent identity, state or lifetime.

Where a pure function, value object or scoped operation is sufficient, prefer the simpler form.

The purpose of the formal architecture is to make the eventual code clearer, not to produce an unnecessarily elaborate framework.

---

### 24. Formal modelling and visual anatomy

Apply the established Metamorphosis Atlas conventions.

Produce appropriate:

- Architectural entity passports.
- UML class diagrams.
- Component diagrams.
- Sequence diagrams.
- State diagrams.
- Typed relationships.
- Cardinality and ownership definitions.
- Operation contracts.
- Algorithm pseudocode.
- Invariant definitions.
- Worked examples.
- Architectural Witnesses.
- Verification scenarios.

Use the architectural magnification model to connect:

- Ecosystem.
- Application.
- Resource.
- Block.
- Text materialisation.
- Cell.
- Boundary.
- Operation.
- Algorithm.

Visual anatomy diagrams should be particularly detailed in this phase.

Show the relationships between actual characters, Cells, SPANs, annotations, selections and geometry.

Prefer SVG or other clear visual diagrams over ASCII where the visual relationships materially aid understanding.

Ensure that diagrams remain legible in the Architecture Atlas.

Maintain stable architectural identifiers and structured metadata.

---

### 25. Architectural Witnesses and traceability

For each significant proposed architectural contract, establish bidirectional traceability between:

- Architectural principles.
- Design intentions.
- Decisions.
- Entity definitions.
- Operations.
- Historical implementations.
- Current implementations.
- Consumer requirements.
- Tests.
- Performance considerations.
- Outstanding questions.

Use multiple witnesses where available.

Do not present a single source file as definitive evidence for a broad architectural claim.

Where historical implementations disagree, document the differences and explain their architectural significance.

The eventual implementation agent should be able to move from a specification to relevant historical code and from historical code back to the architectural concept it illustrates.

---

### 26. Structured metadata and Architecture Atlas

Continue the approved structured metadata convention for substantial architectural documents.

Maintain machine-readable identifiers and relationships for:

- Entities.
- Operations.
- Witnesses.
- Source anchors.
- Design intentions.
- Decisions.
- Invariants.
- Verification scenarios.
- Outstanding questions.

Markdown and declarative metadata remain authoritative.

Ensure the new material is accessible through the Architecture Atlas.

Do not create a separate proprietary documentation representation.

The eventual ambition remains for Metamorphosis to become a native Mutable Dossier.

---

### 27. Decisions and unresolved questions

Review outstanding questions from previous phases where they materially affect the core editor.

Pay particular attention to:

- Character and coordinate semantics.
- Annotation boundary affinity.
- Local mutation authority.
- Resident materialisation ownership.
- Cross-Block annotations.
- Source correspondence validity.
- Semantic annotation survival.
- Specialist editor integration.
- Selection restoration.
- Geometry invalidation.

Where the evidence supports a clear recommendation, formulate a proposed Architectural Decision Record.

Where multiple viable approaches remain, present their trade-offs and identify the human decision required.

Do not silently settle consequential architectural questions.

Do not elevate implementation accidents into architectural requirements.

---

### 28. Scope boundaries

Phase V should establish the core mechanics of text representation, editing, standoff annotation and their immediate consequences.

The following remain principally within subsequent phases:

**Phase VI — Resource Mutation, Synchronisation and History**

- Full transaction and mutation propagation architecture.
- Multi-owner mutation acceptance.
- Undo and Redo history architecture.
- Persistence boundaries.
- Recovery.
- Cross-occurrence reconciliation.

**Phase VII — Composition and Material Grammar**

- Composite Block architecture.
- Dossier composition.
- Authorable research instruments.
- Spread and Leaf composition.
- Portals.
- Advanced spatial material transformations.

**Phase VIII — Rendering, Geometry and Performance**

- Detailed rendering pipelines.
- Advanced geometry optimisation.
- Progressive materialisation.
- Level-of-detail representations.
- Large spatial environments.
- Graph node materialisation.

**Phase IX — Persistence, Retrieval and Recovery**

- Durable resource formats.
- Database boundaries.
- MutaQL formal semantics and execution providers.
- Indexing.
- Workspace exchange.
- Recovery.

Investigate interfaces to these areas where necessary, but do not allow Phase V to expand into their complete specification.

---

### 29. Changelog and progress reporting

Continue maintaining `metamorphosis/CHANGELOG.md`.

For this and subsequent phases, distinguish:

#### Architectural changes

Summarise what has changed in our understanding of Mutable.

#### Decisions

Identify approved, proposed, superseded and unresolved decisions.

#### File changes

List:

- Added files.
- Updated files.
- Deleted files.
- Renamed files.

#### Verification

Distinguish:

- Source inspection.
- Documentary validation.
- Existing test evidence.
- Historical performance measurements.
- Proposed future acceptance tests.

Update the investigation programme, specification matrix, maturity ledger and relevant indexes.

The human architect should be able to review the architectural changes without repeatedly inspecting the entire knowledge base.

---

### 30. Restrictions

This remains a documentation-only architectural undertaking.

Do not:

- Modify Mutable's production code.
- Implement the reconstructed editor.
- Create production scaffolding.
- Install implementation dependencies.
- Introduce experimental runtime implementations.
- Generate executable prototypes.
- Begin implementing MutaQL, Folio, Dossier or Dialectic.

Declarative examples, diagrams, formal specifications and illustrative pseudocode are permitted.

The separately authorised Architecture Atlas viewer remains a narrowly scoped auxiliary tool.

Do not modify the historical academic Codex implementation.

Place all Phase V architectural deliverables within `metamorphosis/`.

---

### 31. Deliverables

Produce:

1. Core editor architectural archaeology.
2. Comparative historical implementation analysis.
3. Formal Cell and text materialisation specifications.
4. Character and coordinate semantics investigation.
5. Cell/SPAN architecture specification.
6. Standoff property architecture specification.
7. Boundary and affinity specification.
8. Core editor operation contracts.
9. Detailed algorithm pseudocode.
10. Worked character-level mutation traces.
11. Caret and selection specification.
12. Input and composition investigation.
13. Geometry and invalidation contracts.
14. SVG annotation rendering contracts.
15. Folio correspondence mutation investigation.
16. Semantic validity investigation.
17. Ghost Block mutation implications.
18. Independent occurrence contracts.
19. Specialist editor integration investigation.
20. Performance and complexity analysis.
21. Future verification workload matrix.
22. Architectural Witnesses and source anchors.
23. Formal UML and visual anatomy diagrams.
24. Proposed decisions and outstanding questions.
25. Updated architectural metadata and progress records.
26. Updated changelog.

Conclude with:

`metamorphosis/progress/phase-reports/PHASE_05_CORE_STANDOFF_EDITOR_REPORT.md`

The report should summarise:

- What has been recovered from historical Speedy.
- What the current Mutable implementation establishes.
- What should be preserved.
- What should be simplified.
- What requires genuinely new architecture.
- Which operation semantics are sufficiently specified.
- Which decisions require human review.
- Which concerns are carried into Phase VI and later phases.

Stop at the completion of Phase V and submit the findings for human architectural review.

---

### 32. Definition of success

Phase V succeeds when the human architect and a future implementation agent can examine an ordinary text mutation and understand precisely:

- Which objects exist.
- Who owns them.
- Which objects change.
- Which objects do not change.
- How text and annotation boundaries are maintained.
- How selections survive.
- How geometry is invalidated.
- How semantic validity is qualified.
- How source evidence is preserved.
- How other occurrences are informed.
- What work is synchronous.
- What work may be deferred.
- What the operation costs.
- Which historical implementations support the design.

The resulting architecture should preserve the expressive power of Speedy while making its essential machinery easier to understand, implement, verify and maintain.

**The objective is not to invent a more elaborate editor architecture. It is to recover and formalise the smallest coherent architecture capable of delivering Mutable's distinctive text and standoff capabilities.**

## Glossary

- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Text coordinates](../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
- [Ghost](../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
