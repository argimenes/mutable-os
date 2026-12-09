# Project Metamorphosis
## Supplementary Investigation — Academic Codex Archaeology and CARDex

### 1. Newly available archaeological source

The human architect has made the historical academic Codex repository available locally.

The repository has been downloaded from GitHub and extracted into a directory named:

`codex.netcore-master/`

This directory resides alongside the existing `metamorphosis/` directory.

The historical repository employs C#, Neo4j and earlier generations of Codex's document editing and semantic knowledge infrastructure.

Treat it as a second major archaeological source for Metamorphosis.

Do not modify it.

### 2. Purpose

The historical academic Codex implementation may contain mature semantic authoring, administration and knowledge exploration capabilities that have not been fully reproduced in current Mutable.

We are particularly interested in recovering the functional and interaction design knowledge embodied in its knowledge-graph administration interfaces.

The objective is to inform the future architectural specification of CARDex as Mutable's comprehensive semantic knowledge workbench.

We are not seeking to reproduce the historical visual styling, technology stack or implementation architecture.

### 3. Restrictions

This remains a documentation-only investigation.

- Do not modify either implementation.
- Do not install dependencies.
- Do not start the historical application or its database.
- Do not migrate historical data.
- Do not write production code.
- Place all new deliverables within `metamorphosis/`.

Use static source-code archaeology and available historical documentation.

Clearly distinguish observed implementation, inferred behaviour, historical design intent and proposed Metamorphosis capabilities.

### 4. Investigate the historical knowledge administration area

Locate the administrative interfaces concerned with the creation, inspection, modification, discovery and maintenance of semantic knowledge.

Investigate, where present:

- Entities.
- Names and aliases.
- Entity classification.
- Claims.
- Claim participants and roles.
- Claim Qualifiers.
- Traits.
- Trait hierarchies.
- Relationships and MetaRelations.
- Concepts and concept hierarchies.
- Time.
- DataSets and DataPoints.
- Evidence and source references.
- Semantic search.
- Graph traversal.
- Record merging.
- Record deletion and retirement.
- Data validation.
- Other significant knowledge administration capabilities.

Do not assume that this list exhausts the historical functionality.

Identify additional capabilities discovered during the investigation.

### 5. Recover complete vertical slices

Do not restrict the investigation to HTML templates or screenshots.

For representative capabilities, trace the complete implementation through:

1. User-facing interface.
2. Client-side interaction logic.
3. View model or state representation.
4. API request.
5. Controller or endpoint.
6. Domain model.
7. Validation.
8. Repository or persistence operation.
9. Neo4j query.
10. Result representation.
11. Subsequent navigation or presentation.

Where a particular layer does not exist, document the actual architecture rather than forcing it into this model.

Recover the semantic intent underlying each operation.

### 6. Historical semantic ontology

Compare the academic Codex semantic ontology with the ontology recovered from current Mutable during Phase III.

Investigate:

- Concepts that have survived substantially unchanged.
- Concepts that have evolved.
- Concepts that have been renamed.
- Concepts that have been simplified.
- Concepts that have disappeared.
- Historical capabilities not yet reproduced.
- Expressive differences between the historical and current models.
- Technology-specific representations that should not be mistaken for domain semantics.

Pay particular attention to Claims, Traits, participant roles, temporal qualifications, evidence and MetaRelations.

Do not assume that the historical model is inherently superior merely because it is older or more elaborate.

### 7. Historical UX anatomy

Produce visual UX anatomy diagrams for significant historical knowledge administration screens.

Where the application cannot be inspected live, reconstruct schematic interfaces from the available templates, styles and interaction logic.

Label these explicitly as source-derived reconstructions rather than screenshots.

Identify:

- Interface regions.
- Available operations.
- Contextual actions.
- Navigation.
- Search and filtering.
- Editing mechanisms.
- Progressive disclosure.
- Validation.
- Relationships to other screens.
- Relevant domain concepts.
- Source reference anchors.

Use SVG or other suitable static visual representations where these improve upon ASCII schematics.

### 8. CARDex comparative capability matrix

Produce a comparative capability matrix covering:

| Capability | Academic Codex | Current Mutable | Metamorphosis direction |
|---|---|---|---|

For each significant capability, record:

- Historical implementation status.
- Current implementation status.
- Historical UX.
- Current UX.
- Relevant semantic operations.
- Expressive differences.
- Useful historical techniques.
- Existing limitations.
- Recommended treatment.

Use explicit status distinctions such as:

- Implemented.
- Partially implemented.
- Proposed.
- Not located.
- Requires investigation.

Do not treat failure to locate a capability as proof that it never existed.

### 9. Architectural Witnesses across repositories

Extend the Architectural Witness and source anchor conventions to accommodate multiple repositories.

Each historical source reference must identify its repository of origin unambiguously.

Use repository-relative paths, symbols, relevant line ranges and revision information where available.

If the extracted ZIP lacks Git metadata, record that limitation.

Seek multiple complementary witnesses for significant semantic concepts and operations.

For example, a Claim might be illuminated by:

- Historical C# domain definitions.
- Historical Neo4j persistence.
- Historical administrative authoring interfaces.
- Historical query mechanisms.
- Current SQLite semantic definitions.
- Current CARDex editing mechanisms.
- Current contextual authoring through Pivot or Gloss.

Maintain bidirectional traceability.

### 10. CARDex as a semantic knowledge workbench

Investigate the architectural direction of CARDex as a comprehensive environment for inspecting, authoring, querying, curating and maintaining workspace knowledge.

Distinguish its responsibilities from:

- Scry.
- Gloss.
- The Pivot.
- Linked Entity References.
- Dossier.
- Thesis.
- Dialectic.
- Cavern.

Identify operations that should be shared across these interfaces.

CARDex should not become an isolated database administration application that duplicates the domain behaviour of Mutable's contextual semantic interfaces.

Its distinctive contribution should be the breadth and depth of knowledge management capabilities it exposes.

### 11. Proposed CARDex UX architecture

Based on the comparative investigation, propose a high-level CARDex UX architecture.

Consider:

- Record browsing.
- Record inspection.
- Detailed semantic editing.
- Claim composition.
- Participant and role management.
- Qualifier editing.
- Evidence inspection.
- Trait hierarchy navigation.
- Concept classification.
- Relationship exploration.
- Advanced querying.
- Source navigation.
- Record reconciliation.
- Provenance inspection.
- Bulk operations where appropriate.

Use formal architectural entity definitions, relationship models, interaction diagrams and visual UX anatomy.

Do not prematurely settle the final visual design.

### 12. Historical editor evidence for Phase V

While surveying the historical repository, identify the principal locations of earlier standoff property editor implementations.

In particular, locate relevant historical evidence concerning:

- Speedy.
- Cells or character objects.
- Character SPANs.
- DOM back-pointers.
- Character ordering.
- Text insertion and deletion.
- Standoff property boundaries.
- Range transformation.
- Selection.
- Caret handling.
- Cached geometry.
- SVG annotation rendering.
- Incremental updates.
- Performance optimisations.

Create preliminary source reference anchors for these discoveries.

Reserve the detailed editor investigation for Phase V.

### 13. Deliverables

Integrate the following into the existing Metamorphosis documentation hierarchy:

- Historical repository inventory.
- Academic Codex semantic ontology comparison.
- Historical knowledge administration UX atlas.
- Representative vertical-slice investigations.
- CARDex comparative capability matrix.
- Proposed CARDex architectural direction.
- Historical Architectural Witnesses.
- Cross-repository source reference anchors.
- Preliminary historical editor source inventory.
- Updated architectural questions and maturity ledger.

Avoid duplicating the existing Phase III specifications.

Extend and cross-reference them where appropriate.

### 14. Report

Conclude with:

`metamorphosis/progress/phase-reports/PHASE_03B_ACADEMIC_CODEX_ARCHAEOLOGY_REPORT.md`

Include:

- Principal historical discoveries.
- Significant capabilities worth recovering.
- Semantic expressiveness differences.
- Historical UX patterns worth preserving.
- Historical approaches requiring reconsideration.
- Implications for CARDex.
- Implications for the Metamorphosis ontology.
- Relevant historical editor discoveries for Phase V.
- Source evidence and limitations.
- Questions requiring human architectural decisions.
- Links to the principal deliverables.

Stop upon completion and submit the findings for review.

Do not commence implementation.

**The objective is to preserve the accumulated design knowledge of Codex and Mutable, not merely the latest expression of that knowledge.**

## Glossary

- [Trait](../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Filesystem directory](../ontology/glossary.md#term-folder) — A folder containing named filesystem entries.
- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
