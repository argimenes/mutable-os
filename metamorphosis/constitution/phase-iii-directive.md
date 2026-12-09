# Project Metamorphosis
## Phase III — The Workspace Knowledge Graph, Semantic Ontology and Knowledge UX

### 1. Phase II review and authorisation

Phase II has been reviewed and approved.

The investigations into identity, ownership, text materialisation, Block Sovereignty and representational independence are encouraging.

Particularly valuable discoveries include:

- The existing shared resident character sequence.
- The independent editor states and reconciliation mechanisms employed by CodeMirror.
- The distinction between intrinsic Block rendering and specialised application tooling.
- The existing architectural coupling between certain Block registrations and application activation.
- Historical performance evidence concerning multiple visible occurrences of the same resource.

Preserve these discoveries and their source reference anchors for subsequent investigations.

However, we are revising the proposed sequencing of Metamorphosis.

Rather than immediately proceeding into the detailed mechanics of text mutation and synchronisation, we wish to establish greater architectural breadth across Mutable's principal domains.

The document infrastructure has received substantially more attention than the knowledge infrastructure.

Phase III will redress that imbalance.

### 2. Continuing restrictions

Metamorphosis remains an architectural and specification undertaking.

All deliverables must reside within the existing root-level `metamorphosis/` directory.

Do not:

- Modify the existing Mutable implementation.
- Write production code.
- Scaffold the reconstructed application.
- Install dependencies.
- Implement experimental prototypes.
- Create executable architectural tooling.
- Prematurely prescribe database schemas, protocols or implementation frameworks.

Clearly demarcated pseudocode, architectural diagrams, declarative specifications, illustrative data representations and worked behavioural examples are permitted.

The existing Mutable implementation remains archaeological evidence, not architectural authority.

Continue creating precise source reference anchors to files, functions, classes, types, schemas, tests and historical reports that may provide useful knowledge during later implementation.

### 3. Update the Metamorphosis Constitution

Our architectural discussions since Phase II have established several additional foundational principles.

Update the Constitution and associated Design Intent Records to reflect them.

The following organisation is proposed and may be refined where necessary, provided the substance of the principles is preserved.

#### Philosophical principles

**01. Mutability**

Mutable resources should be capable of transformation without unnecessarily forfeiting their identity, semantic associations, provenance or accumulated knowledge.

Content, structure, presentation, composition and context should be capable of evolving independently wherever their intrinsic nature permits.

Transformations should be intentional, intelligible and, where appropriate, reversible or traceable.

The architecture should favour meaningful transformation and recomposition over unnecessary destruction and recreation.

Mutability does not imply that everything must be mutable. Immutability may itself be a meaningful property of a contribution, historical record, source or preserved state.

Mutability is the defining principle of Mutable.

**Same Thing. Many Forms.**

**02. Semantic Independence**

Semantic annotations and knowledge exist independently of their visual representations.

Their identity and meaning must not be subordinated to DOM structure, rendering technology or a particular application.

**03. Resource Independence**

Independently meaningful resources are not inherently owned by the applications through which they are experienced.

This does not imply that every application must provide equivalent editing capabilities or specialised workflows for every resource.

**04. Provenance**

Mutable should preserve meaningful information about the origins, authorship, derivation and transformation of knowledge.

Preservation of provenance does not require indiscriminate recording of every transient operation.

#### Architectural principles

**05. Block Sovereignty**

Blocks encapsulate their content, intrinsic behaviour and presentation machinery.

Compatible hosts should not need to independently implement the rendering or intrinsic domain-specific behaviour of a Block.

**06. Representational Independence**

A resource may possess multiple representations without those representations being required to share their internal implementation machinery.

Synchronisation occurs through appropriate resource-level contracts.

**07. Composability**

Complex resources should be capable of being assembled, rearranged and recomposed from simpler constituents.

Shared compositional mechanisms should be preferred where genuine commonality exists.

**08. Local Authority**

A Mutable workspace is a locally authoritative environment.

Its ordinary operation must not depend upon continuous network connectivity, remote coordination or distributed consensus.

Human collaboration occurs primarily through the deliberate exchange and integration of workspace material.

**09. Knowledge Graph Coherence**

The knowledge graph provides a coherent logical representation of the interconnected resources and knowledge of the workspace.

This does not imply that every resource must be physically stored within a single database.

Distinguish logical representation from physical persistence and authoritative records from derived representations.

#### Engineering principles

**10. Locality**

The cost of an operation should be determined primarily by the material it affects rather than by the amount of unrelated material surrounding it.

**11. Latent Complexity**

Complexity should remain latent until the capabilities requiring it are invoked.

Unused applications, semantic facilities, specialised Block types and rendering mechanisms should impose minimal unnecessary overhead upon ordinary operations.

**12. Architectural Economy**

Every significant abstraction, dependency, service and mechanism must justify its existence.

Do not introduce complexity to satisfy hypothetical requirements that Mutable does not possess.

**13. Human Legibility**

The eventual implementation must favour concise functions, clear responsibilities, cohesive modules, explicit dependencies, understandable control flow and intentional extension points.

A human developer must be capable of understanding the code without requiring AI mediation.

**14. Local-first Responsiveness**

Mutable aspires to the responsiveness and local-first performance characteristics of Obsidian, while supporting block-based document editing, standoff properties, sophisticated semantic annotation and a statement-based knowledge graph.

Obsidian is a performance reference, not an architectural template.

Mutable's additional capabilities must not impose unnecessary costs upon ordinary document editing merely because those capabilities exist.

### 4. Introduce Mutability as an architectural dimension

Extend the multidimensional Architecture Atlas to explicitly accommodate Mutability.

This may be represented as an independent dimension or as a clearly identifiable cross-cutting dimension intersecting behavioural, temporal, structural and informational concerns.

For every significant architectural entity, progressively establish:

- What can change?
- What must remain invariant?
- Which transformations preserve identity?
- Which transformations establish new identities?
- Which transformations alter composition?
- Which transformations affect semantic associations?
- What happens to existing references?
- Which transformations are reversible?
- Which transformations require provenance?
- Which transformations are intentionally prohibited?

Incorporate these questions into the architectural passport conventions.

Investigate representative transformations including:

- Renaming an Entity.
- Reclassifying an Entity.
- Qualifying a Claim.
- Rebinding a Mention.
- Moving a Block between Documents.
- Splitting or merging Blocks.
- Changing a Block's presentation.
- Transcluding a resource.
- Deriving a new resource.
- Retiring text into a Ghost Block.
- Reversing, folding or recomposing a material object.
- Importing externally authored knowledge.

Distinguish mutation, projection, derivation, copying, recomposition, retirement and restoration.

Do not assume that all transformations should preserve identity.

### 5. Mutable is not a distributed collaborative editor

The human architect has explicitly clarified the intended collaboration model.

Mutable is **not intended to be a live distributed editing environment comparable to Google Docs**.

The primary architectural target is a local-first workspace.

Multiple occurrences of a Block within that workspace must remain coherent, but this does not constitute a requirement for distributed collaborative editing.

Distinguish three separate problems:

| Problem | Architectural priority |
|---|---|
| Synchronising multiple occurrences within a local workspace | Foundational |
| Reconciling asynchronously exchanged workspace material | Foundational |
| Live editing across independently authoritative remote workspaces | Optional future capability |

Do not conflate these problems.

In particular:

- Do not presume CRDTs are necessary.
- Do not presume operational transformation is necessary.
- Do not introduce distributed consensus mechanisms.
- Do not require every character or Block operation to carry distributed collaboration metadata.
- Do not design a distributed document architecture merely because multiple local presentations may exist.

Investigate the simplest coherent model of local mutation authority, operation ordering and revision validation that satisfies Mutable's actual requirements.

The CodeMirror reconciliation discoveries from Phase II should remain available as evidence for later investigation.

### 6. Asynchronous collaboration through workspace packages

The preferred model of human collaboration is asynchronous exchange through the export and import of workspace packages.

Researchers should be able to develop independent workspaces, exchange selected material and deliberately incorporate one another's contributions.

They need not maintain identical workspaces or continuously synchronised Documents.

Investigate workspace packages as portable representations of selected resources and their associated knowledge.

Potential constituents include:

- Documents.
- Blocks.
- Entities.
- Mentions.
- Claims.
- Claim Qualifiers.
- Traits.
- Relationships.
- Evidence references.
- Trails and Waypoints.
- Dossiers.
- Associated assets.
- Source references.
- Dependency information.
- Authorship and provenance.
- Revision information.
- Package metadata.

These are candidate constituents, not a prescribed package format.

Investigate the conceptual distinction between:

- Exporting a Document.
- Exporting a collection of resources.
- Exporting a selected semantic subgraph.
- Exporting a research Trail or Dossier.
- Exporting a complete workspace.
- Exporting a set of changes or contributions.

Determine what information is necessary to preserve the meaning and integrity of exported material.

Investigate dependency closure, external references, unresolved references and selective inclusion.

Do not settle the physical package format during this phase.

### 7. Import, reconciliation and provenance

Investigate the architectural responsibilities of importing workspace material.

Consider scenarios such as:

- An imported Entity has an identity already recognised by the recipient.
- Two Entities appear to describe the same person but possess different identifiers.
- An imported Claim concerns an existing Entity.
- An imported Claim contradicts a locally authored Claim.
- An imported Document contains annotations referencing unavailable resources.
- A locally modified Document is also present in an imported package.
- An imported Trail refers to Documents already present in the workspace.
- An imported package contains a newer or older revision of a resource.
- A researcher imports only a selected portion of a package.

Do not treat disagreement between Claims as inherently equivalent to a database conflict.

Two contradictory assertions may both be meaningful scholarly contributions.

Distinguish:

- Identity reconciliation.
- Duplicate detection.
- Revision conflict.
- Semantic disagreement.
- Missing dependencies.
- Invalid references.
- Authorship.
- Provenance.
- Deliberate coexistence.

Investigate how the user might inspect, compare, selectively accept, merge, retain separately or reject imported material.

The UX of reconciliation is as important as its underlying data mechanics.

Do not presume automatic merging is always desirable.

### 8. Optional live collaboration, particularly with AI

The local-first and asynchronous collaboration principles do not prohibit isolated live collaboration capabilities.

AI-assisted co-editing is a particularly relevant example.

An AI agent might:

- Suggest textual changes.
- Modify a Document with appropriate authorisation.
- Participate as a co-editor.
- Create semantic annotations.
- Propose Entities or Claims.
- Attach commentary.
- Perform semantic enrichment.
- Assemble or revise a Dossier.
- Execute authorised knowledge operations.

Investigate how such capabilities could participate through the same logical resource and semantic operation contracts employed by human-facing interfaces.

AI should not require direct manipulation of DOM nodes, Cell objects or application internals.

Distinguish AI suggestions from accepted mutations.

Consider:

- Authorisation.
- Scope of delegated capabilities.
- Revision validation.
- Stale proposals.
- Human review.
- Undo and recovery.
- Attribution.
- Provenance.
- Local mutation authority.

A remotely hosted AI service may participate without becoming authoritative over the local workspace.

Do not allow optional AI collaboration requirements to dictate the entire underlying document architecture.

### 9. The knowledge graph represents the workspace

The principal investigation of Phase III concerns the underlying knowledge graph representation of Mutable's entire workspace.

The knowledge infrastructure must not be understood merely as a database of Entities mentioned in Documents.

It is the interconnected logical representation of the workspace's meaningful resources, semantic objects and relationships.

Investigate the representation of:

- Workspaces.
- Documents.
- Blocks.
- Entities.
- Mentions.
- Claims.
- Qualifiers.
- Traits.
- Relationships.
- Sources.
- Evidence.
- Dossiers.
- Trails.
- Waypoints.
- Spaces.
- Other meaningful resource types.

Determine which of these are currently represented in the graph, which are represented indirectly and which are absent.

Distinguish domain knowledge from operational or implementation state.

Do not assume that transient objects such as Cells, SPANs, caret positions, window geometry or rendering caches belong in the durable knowledge graph.

Equally, do not assume that every meaningful resource must be physically stored in the graph database.

The objective is logical coherence, not compulsory centralisation of storage.

### 10. Establish a dedicated knowledge infrastructure branch of the Atlas

The knowledge infrastructure must receive architectural scrutiny comparable to the document infrastructure.

Establish a hierarchical Atlas branch resembling the following:

```text
Mutable OS
├── Document infrastructure
├── Knowledge infrastructure
│   ├── Workspace graph
│   ├── Semantic ontology
│   │   ├── Entities
│   │   ├── Classification
│   │   ├── Mentions
│   │   ├── Claims
│   │   ├── Participants and roles
│   │   ├── Qualifiers
│   │   ├── Traits
│   │   ├── Relationships
│   │   ├── Temporal knowledge
│   │   ├── Quantitative knowledge
│   │   └── Evidence and provenance
│   ├── Semantic operations
│   ├── Knowledge interaction and UX
│   ├── Text–graph integration
│   ├── Knowledge persistence
│   ├── Indexing and retrieval
│   └── Workspace exchange
├── Desktop and application runtime
└── Composition and Material Grammar
```

This is an illustrative hierarchy rather than a final module decomposition.

Extend the architectural passports, entity coverage ledger and multidimensional diagrams accordingly.

The knowledge branch must support progressive magnification down to individual semantic concepts and operations.

### 11. Distinguish the two ontologies

Metamorphosis now concerns two different but related ontologies.

**The architectural ontology** describes the software system itself: resources, Blocks, applications, hosts, projections, Cells, capabilities, commands and other architectural entities.

**The semantic knowledge ontology** describes the kinds of knowledge that Mutable allows users to represent: Entities, Claims, Traits, Relationships, Time, evidence and related concepts.

Do not conflate these.

Investigate where they intersect.

A Document, for example, may be both an architectural resource and an object of semantic knowledge.

The distinction should remain explicit throughout the Atlas.

### 12. Recover the semantic ontology

Undertake a substantial archaeological investigation of Mutable's semantic knowledge model.

Recover both its current implementation and the historical design knowledge embodied in available documentation, reports and source history.

#### 12.1 Entities and classification

Investigate:

- Entity identity.
- Names and aliases.
- Descriptions.
- Entity types.
- Classification.
- Type hierarchies.
- Entity creation.
- Entity renaming.
- Entity merging.
- Entity retirement.
- Entity references.
- Relationships between Entities and resources.

Determine which information constitutes an Entity's identity and which merely describes it.

Investigate the distinction between a change in an Entity's name and a change in the textual wording of its Mentions.

#### 12.2 Mentions

Investigate:

- Mentions as textual occurrences.
- Entity binding.
- Mention identity.
- Mention boundaries.
- Mention creation and removal.
- Mention rebinding.
- Source context.
- Cross-document discovery.
- Derived mention indexes.
- Relationships between Mentions and standoff properties.

Determine what happens when underlying text is edited, moved, copied, transcluded, retired or deleted.

Distinguish a canonical Mention from its derived appearances in search results and other projections.

#### 12.3 Claims and statement-based knowledge

Mutable employs a statement-based knowledge model.

Investigate its expressive characteristics rather than reducing it prematurely to a conventional collection of subject–predicate–object triples.

Recover the existing representation of:

- Claims.
- Claim types.
- Participants.
- Participant roles.
- Claim Qualifiers.
- Evidence.
- Authorship.
- Revision.
- Temporal scope.
- Uncertainty or confidence, where supported.
- Relationships between Claims and Entities.
- Relationships between Claims and other Claims, where supported.

Investigate the meaning and lifecycle of a Claim independently of its physical database representation.

Use worked examples of simple and complex statements.

Determine which forms of change preserve Claim identity and which may warrant a distinct Claim.

#### 12.4 Traits

Recover the rationale for Traits and their relationship to Claims.

Investigate:

- Trait as a specialised Claim, where supported.
- Trait classification.
- Trait hierarchies.
- Trait inheritance or implication, where supported.
- Trait values.
- Qualifiers.
- Evidence.
- Temporal applicability.
- Contradictory or competing Traits.

Distinguish observed implementation from proposed semantic behaviour.

#### 12.5 Relationships

Investigate:

- Relationship identity.
- Relationship types.
- Directionality.
- Participant roles.
- Cardinality.
- Qualifiers.
- Temporal scope.
- Evidence.
- Provenance.
- Relationships between Relationships and Claims.

Recover the rationale behind the historical evolution from MetaRelation to Relationship where evidence is available.

Determine whether Relationships and Claims represent fundamentally distinct concepts or share meaningful underlying structures.

Do not consolidate them prematurely.

#### 12.6 Temporal knowledge

Recover Mutable's existing and proposed treatment of Time.

Investigate:

- Dates.
- Intervals.
- Precision.
- Approximation.
- Seasons.
- Sections or subdivisions of time.
- Relative temporal expressions.
- Uncertain temporal boundaries.
- Temporal applicability of Claims and Relationships.

Determine which of these capabilities are implemented, partially implemented or merely proposed.

Temporal representation must be sufficiently expressive for historical and scholarly research.

#### 12.7 Quantitative knowledge

Investigate DataSet and DataPoint concepts and associated quantitative representations.

Consider:

- Measurements.
- Values.
- Units.
- Dimensions.
- Temporal applicability.
- Source evidence.
- Relationships to Entities and Claims.
- Aggregation and visualisation.

Do not invent capabilities absent from the existing implementation or design history. Record them as potential extensions where justified.

#### 12.8 Evidence and provenance

Investigate how knowledge is connected to the material from which it originates.

Distinguish:

- A source.
- A textual passage.
- A Mention.
- A standoff reference.
- An evidence reference.
- A Claim.
- An interpretation.
- An author.
- An imported contribution.
- An AI-generated contribution.

Investigate what happens to evidence references when underlying resources are transformed.

This is a particularly important intersection between Mutability and provenance.

### 13. Produce four complementary knowledge models

The knowledge infrastructure must be investigated through at least four complementary models.

**Conceptual model**

What the semantic concepts mean and how they relate.

**Logical model**

How the concepts, identities, relationships and constraints are formally represented.

**Physical model**

How the existing implementation stores, indexes and retrieves them.

**Interaction model**

How users create, inspect, navigate, modify and reason with them.

Do not treat the current SQLite schema as the authoritative conceptual ontology.

We should be capable of reconsidering a storage technology without having to reconsider what an Entity, Claim or Qualifier fundamentally means.

### 14. Semantic operations

Identify and catalogue the fundamental operations performed upon Mutable's knowledge.

Include, where applicable:

- Create Entity.
- Rename Entity.
- Merge Entities.
- Reclassify Entity.
- Retire Entity.
- Bind Mention.
- Rebind Mention.
- Remove Mention.
- Create Claim.
- Modify Claim.
- Qualify Claim.
- Attach evidence.
- Create Relationship.
- Modify Relationship.
- Traverse relationships.
- Query semantic knowledge.
- Aggregate knowledge.
- Navigate to source material.
- Project semantic information into a Document.
- Import knowledge.
- Export knowledge.
- Reconcile knowledge.

For each significant operation, investigate:

- Intent.
- Preconditions.
- Inputs.
- Outputs.
- Authoritative state.
- Validation.
- Identity consequences.
- Mutability.
- Side effects.
- Persistence.
- Provenance.
- Undo and recovery.
- Failure conditions.
- Relevant UX entry points.
- Source reference anchors.

Investigate whether multiple interfaces currently implement equivalent semantic operations independently.

The eventual architecture should allow the same logical operation to be invoked through different interfaces without duplicating its essential domain behaviour.

### 15. Knowledge UX — a first-class architectural investigation

The database-side user experience is not an incidental collection of forms and dialogs.

It is a central part of Mutable's identity.

Mutable allows users to work with knowledge contextually, often while reading, writing or exploring source material.

Map the existing and proposed UX of at least the following facilities.

#### 15.1 Scry

Investigate:

- Command-first discovery.
- Search sigils and modes.
- Entity name and alias discovery.
- Mention discovery.
- Source selection.
- Selection preservation.
- Changing search terms while retaining relevant text selection.
- Expanding selection to multiple occurrences.
- Binding multiple occurrences to an Entity.
- Automatic selection and mention conventions.
- Keyboard navigation.
- Contextual invocation.

Recover the semantic operations underlying these interactions.

#### 15.2 CARDex

Investigate:

- Record browsing.
- Search.
- Sorting.
- Filtering.
- Regular-expression search.
- Documents.
- Mentions.
- Claims.
- Relationships.
- Dossiers.
- Editing.
- Retirement and soft deletion.
- Navigation to source material.

Distinguish CARDex-specific presentation from shared knowledge operations.

#### 15.3 Gloss

Investigate lightweight contextual semantic authoring.

Include:

- Gloss types.
- Inline authoring conventions.
- Contextual disambiguation.
- Local semantic notes.
- Claims and evidence.
- Argumentative structures.
- Relationships between Gloss and the underlying knowledge ontology.

Determine which Gloss capabilities are implemented and which remain design intentions.

#### 15.4 The Pivot

Investigate the anchored semantic inspection and editing model.

Include:

- Invocation from a Mention.
- Claims associated with an Entity.
- Relationships.
- Mentions.
- Progressive disclosure.
- Contextual editing.
- Relinking.
- Creation of new semantic records.
- Anchoring and visual presentation.
- Relationships to shared semantic operations.

Distinguish the Pivot's material and spatial presentation from its knowledge capabilities.

#### 15.5 Linked Entity References

Investigate:

- Document-level Entity discovery.
- Mention frequency.
- Graph occurrence counts.
- Hover highlighting.
- Source navigation.
- Contextual inspection.
- Relationships between local and workspace-wide knowledge.

#### 15.6 Dynamic fields and semantic projections

Investigate how semantic knowledge may be projected into Documents.

Include:

- Dynamic field syntax.
- Entity field references.
- Micro-transclusions.
- Templates.
- Refresh and invalidation.
- Missing references.
- Presentation versus authored text.
- Live versus snapshot semantics.

#### 15.7 Graph exploration

Investigate existing graph navigation and visualisation capabilities.

Consider:

- Neighbourhood exploration.
- Relationship traversal.
- Filtering.
- Semantic queries.
- Source discovery.
- Contextual navigation.
- Selection.
- Progressive expansion.
- Large graph performance.

#### 15.8 Thesis, Dialectic and Dossier

Investigate how these applications or proposed capabilities interact with the knowledge infrastructure.

Include, where supported:

- Argumentation.
- Claims and evidence.
- Structured contributions.
- Semantic conversations.
- AI-assisted inquiry.
- Context assembly.
- Curated knowledge.
- Knowledge projections.
- Interconnected source material.

Distinguish implemented functionality, partial implementation and design intent.

### 16. Map UX as operations, not merely screens

For each significant knowledge interface, produce architectural maps of:

- Entry points.
- User intent.
- Context.
- Available actions.
- Input ownership.
- Semantic operations.
- State transitions.
- Queries.
- Mutation authority.
- Persistence consequences.
- Result presentation.
- Navigation.
- Error and recovery behaviour.

Where useful, include annotated wireframes or schematic interface diagrams.

These should document architectural responsibilities and interaction semantics, not prematurely prescribe final visual styling.

Investigate representative end-to-end workflows.

For example:

1. Select text in a Document.
2. Invoke Scry.
3. Discover an existing Entity.
4. Bind the selected text as a Mention.
5. Inspect the Entity through the Pivot.
6. Create a Claim.
7. Attach evidence.
8. Discover the Claim through CARDex.
9. Navigate back to its source passage.

Identify which architectural entities and semantic operations participate at each stage.

We should eventually be able to follow a user action from its UX entry point down to its logical operation, authoritative state and resulting representations.

### 17. Text–graph integration and authority

The relationship between the document infrastructure and the knowledge infrastructure deserves particular attention.

Investigate the authoritative ownership of:

- Document content.
- Block content.
- Standoff properties.
- Entity identities.
- Mention identities.
- Mention locations.
- Claims.
- Qualifiers.
- Relationships.
- Evidence references.
- Live unsaved changes.
- Persisted resource state.
- Derived search indexes.
- Graph projections.
- Vector embeddings.
- Cached semantic summaries.

Produce an authority matrix distinguishing:

- Canonical information.
- Resident authoritative information.
- Persisted authoritative information.
- Derived information.
- Cached information.
- Presentation state.

Investigate how these representations remain coherent without unnecessary coupling.

Representative scenarios should include:

- Editing text before a Mention.
- Editing text within a Mention.
- Deleting a Mention.
- Renaming its Entity.
- Rebinding a Mention.
- Moving its containing Block.
- Transcluding its containing Block.
- Retiring its source text into a Ghost Block.
- Deleting or restoring a Document.
- Importing external semantic knowledge.

An Entity rename must not be assumed to require alteration of historical source wording.

A deleted Mention must not be assumed to justify deletion of its Entity or associated Claims.

The architecture must preserve the distinction between source material and interpretations of that material.

### 18. Physical persistence and retrieval archaeology

Investigate the existing SQLite implementation and associated knowledge infrastructure.

Include:

- Database organisation.
- Tables and relationships.
- Identity conventions.
- Indexes.
- Transactions.
- Revision checking.
- Query interfaces.
- Graph traversal.
- Full-text search.
- Resource indexing.
- Derived records.
- Migration.
- Recovery.
- Workspace binding.
- Cavern lifecycle.
- Database startup.
- Resource unloading.

Recover the relevant history of earlier knowledge storage technologies where evidence is available.

Determine what was learned from earlier graph database implementations and subsequent migrations.

Do not prematurely commit Metamorphosis to reproducing the existing physical schema.

The objective of Phase III is to establish conceptual understanding, identify current implementation evidence and expose architectural questions.

### 19. RAG, GraphRAG and derived knowledge

Investigate the relationship between the canonical knowledge graph and retrieval infrastructure.

Include:

- Opt-in indexing.
- Per-resource indexing.
- Full-text retrieval.
- Vector embeddings.
- Graph-based retrieval.
- Semantic neighbourhoods.
- Context assembly.
- Entity discovery.
- AI-assisted semantic enrichment.
- Index invalidation.
- Re-indexing.
- Resource deletion.
- Provenance of generated material.

Distinguish authoritative semantic knowledge from machine-generated suggestions, embeddings, summaries and other derived representations.

A vector index is not the canonical knowledge ontology.

A generated summary is not automatically an authored Claim.

Investigate how optional retrieval capabilities can remain latent when not required.

### 20. Obsidian as a performance reference

The human architect has clarified Mutable's performance ambition.

Although Mutable differs substantially from Obsidian in its Block architecture, standoff properties, statement-based knowledge graph and application ecosystem, it aspires to comparable local-first responsiveness.

In particular, ordinary block-based document editing should feel lightweight and immediate.

Investigate the architectural implications of this ambition.

The existence of:

- A large knowledge graph.
- Numerous specialised Block types.
- Multiple applications.
- AI-assisted facilities.
- Sophisticated rendering mechanisms.
- Spatial workspaces.
- Retrieval infrastructure.

must not impose unnecessary costs upon ordinary document editing.

Apply the principles of Locality, Latent Complexity and Architectural Economy.

### 21. Investigate the editing hot path

Although detailed text mutation mechanics are reserved for a subsequent phase, identify how knowledge infrastructure currently intersects the latency-critical editing path.

Investigate which operations must occur synchronously and which may be deferred, coalesced or avoided where semantically safe.

Consider:

- Input ownership resolution.
- Local text mutation.
- Standoff property boundary maintenance.
- DOM updates.
- Authoritative resource state.
- Persistence.
- Graph updates.
- Search indexing.
- Related projections.
- Vector indexing.
- AI processing.

Do not defer correctness-critical operations merely to improve perceived performance.

Distinguish immediate authoritative state from durable persistence and derived representations.

Establish the architectural questions surrounding consistency, durability, freshness and recovery.

### 22. Performance evidence and future benchmarks

Extend the performance evidence plan to include comparative workloads inspired by Obsidian.

Proposed benchmark areas include:

- Cold application launch.
- Opening an ordinary Document.
- Typing latency.
- Caret movement.
- Selection.
- Document switching.
- Memory consumption.
- Workspace search.
- Entity discovery.
- Graph query responsiveness.
- Background indexing.
- Resource release.
- Workspace growth.

Where comparisons are meaningful, use equivalent textual content and equivalent hardware.

Distinguish the baseline cost of ordinary editing from the additional cost of explicitly invoked Mutable capabilities.

Include scaling scenarios in which:

- The number of unrelated Documents increases.
- The number of unrelated Blocks increases.
- The knowledge graph grows substantially.
- Additional applications are installed but inactive.
- Additional projections exist but are not visible.
- Background indexing is active.

The expected architectural characteristic is that local editing performance should not materially deteriorate merely because unrelated workspace content or inactive capabilities increase.

Do not invent benchmark results or arbitrary numerical targets.

Recover historical measurements where available and identify future experiments.

Do not implement or execute new experimental tooling during this phase.

### 23. Required architectural diagrams

Produce a coordinated set of diagrams supporting multidimensional exploration.

#### Workspace and structural diagrams

- Logical workspace graph.
- Document and knowledge infrastructure relationships.
- Semantic ontology hierarchy.
- Entity, Mention, Claim, Qualifier and Relationship models.
- Temporal and quantitative knowledge models.
- Evidence and provenance relationships.
- Knowledge infrastructure decomposition.

#### Behavioural and mutability diagrams

- Entity creation and renaming.
- Entity merging.
- Mention binding and rebinding.
- Claim creation and qualification.
- Evidence attachment.
- Source transformation.
- Knowledge retirement and restoration.
- Identity-preserving versus identity-changing transformations.

#### Interaction and UX diagrams

- Scry discovery and binding.
- CARDex inspection and editing.
- Pivot invocation and semantic editing.
- Gloss authoring.
- Linked Entity References.
- Source navigation.
- Dynamic field projection.
- Representative cross-interface knowledge workflows.

#### Informational diagrams

- Conceptual semantic model.
- Logical data model.
- Existing physical data model.
- Authoritative versus derived information.
- Document–graph integration.
- Knowledge indexing and retrieval.

#### Collaboration diagrams

- Local resource mutation authority.
- Workspace package export.
- Workspace package import.
- Dependency resolution.
- Identity reconciliation.
- Preservation of conflicting Claims.
- Optional AI co-editing.

#### Performance diagrams

- Knowledge infrastructure dependencies.
- Editing hot path.
- Deferred and derived work.
- Capability activation.
- Workspace growth versus local operation cost.

Apply the existing Atlas conventions, stable architectural identifiers, magnification levels and as-is/to-be distinctions.

Do not attempt to combine all concerns into a single enormous graph.

### 24. Extend the architectural passports and coverage ledger

Give the knowledge infrastructure equivalent architectural status to the document infrastructure.

Expand significant semantic concepts into navigable architectural entry points.

For example:

```text
Claim
├── Definition and responsibility
├── Identity
├── Participants
│   ├── Participant identity
│   └── Participant roles
├── Qualifiers
├── Evidence
├── Temporal applicability
├── Lifecycle
├── Mutability
├── Creation and editing operations
├── UX entry points
├── Persistence
├── Querying
└── Provenance
```

This is an illustrative decomposition.

Continue refining the hierarchical specification maturity ledger.

A broad semantic infrastructure row should not conceal substantial differences in the maturity of Entity, Claim, Relationship, evidence, query and UX specifications.

### 25. Decision status

Maintain a rigorous distinction between established human decisions, architectural directions and unresolved implementation questions.

#### Established human decisions

- Mutability is a defining constitutional principle.
- Mutable is local-first.
- Mutable is not intended to be a Google Docs-style distributed collaborative editor.
- Human collaboration should occur primarily through asynchronous workspace package export and import.
- Isolated live collaboration capabilities are permissible.
- AI may participate as a live co-editor.
- The knowledge graph represents the interconnected workspace.
- Mutable aspires to Obsidian-like local-first responsiveness for block-based document editing.
- Previously approved decisions concerning Cells, resource independence and Block Sovereignty remain in force.

#### Endorsed architectural directions

- Local mutation authority.
- Representational independence.
- Resource-level synchronisation.
- Portable workspace subgraphs.
- Explicit import reconciliation.
- Provenance preservation.
- Shared semantic operations.
- Latent Complexity.
- Locality.
- Architectural Economy.
- Mutability as an explicit architectural modelling concern.

#### Matters remaining open

- Exact semantic ontology refinements.
- Canonical knowledge state ownership.
- Physical database schema.
- Resource persistence formats.
- Package formats.
- Dependency closure rules.
- Import reconciliation mechanisms.
- Revision protocols.
- Detailed semantic operation contracts.
- Exact AI authorisation and mutation mechanisms.
- Quantitative performance budgets.
- Final implementation technologies.

Do not silently promote an architectural direction into an approved implementation contract.

### 26. Phase III deliverables

Produce or update the following within `metamorphosis/`:

1. Revised Metamorphosis Constitution.
2. Updated Design Intent Records.
3. Updated Architecture Decision Records.
4. Mutability dimension and passport conventions.
5. Hierarchical knowledge infrastructure Atlas.
6. Workspace graph investigation.
7. Semantic ontology investigation.
8. Conceptual, logical and existing physical knowledge models.
9. Semantic operation catalogue.
10. Knowledge UX Atlas.
11. Representative end-to-end semantic workflows.
12. Text–graph integration specification.
13. Data authority matrix.
14. Workspace package and asynchronous collaboration investigation.
15. Import and reconciliation investigation.
16. Optional AI collaboration investigation.
17. Persistence and retrieval archaeology.
18. Updated performance evidence plan.
19. Expanded architectural passports.
20. Updated source reference anchor catalogue.
21. Updated specification maturity ledger.
22. Updated architectural question register.
23. Revised investigation programme.

Integrate these deliverables into the established documentation hierarchy.

Avoid unnecessary duplication.

### 27. Phase III report

Conclude with:

`metamorphosis/progress/phase-reports/PHASE_03_KNOWLEDGE_ONTOLOGY_AND_UX_REPORT.md`

The report must include:

- Executive summary.
- Constitutional refinements.
- Principal architectural discoveries.
- Recovered semantic design knowledge.
- Significant ontology distinctions.
- Knowledge UX findings.
- Representative diagrams.
- Text–graph authority findings.
- Workspace exchange and collaboration findings.
- Performance implications.
- Source evidence.
- Contradictions between existing implementation and proposed architecture.
- Architectural alternatives considered.
- Questions requiring human decisions.
- Links to principal deliverables.
- Recommended reading order.
- Proposed scope of Phase IV.

Report evidence limitations explicitly.

Do not imply that an absent feature is implemented merely because it appears in a design document.

### 28. Subsequent investigation programme

The provisional programme is now:

| Phase | Principal investigation |
|---|---|
| I | Architectural archaeology — completed |
| II | Identity, ownership and representation — completed |
| III | Workspace knowledge graph, semantic ontology and knowledge UX |
| IV | Desktop, windows, application runtime and input gateway |
| V | Core text, Cell and standoff property mechanics |
| VI | Resource mutation, synchronisation and history |
| VII | Composition and Material Grammar |
| VIII | Rendering, geometry and performance |
| IX | Persistence, indexing, retrieval and recovery |
| X | Architectural reconciliation and specification verification |

This programme is provisional.

Identify opportunities for sensible consolidation, but do not sacrifice architectural coverage merely to reduce the number of phases.

### 29. Stop condition

Upon completing Phase III, stop and submit the findings for human architectural review.

Do not commence Phase IV automatically.

Do not commence implementation.

The purpose of Metamorphosis is to understand and specify Mutable sufficiently well that its reconstruction can be deliberate, coherent, efficient and enduring.

We are not merely reconstructing a document editor or a database.

We are reconstructing an environment in which textual, semantic, spatial and material knowledge can be authored, interconnected, transformed and experienced in multiple forms.

**Project Metamorphosis**

*Preserve the identity. Transform the architecture.*

## Glossary

- [Trait](../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
