# Provisional glossary

Phase II expands these terms into [resource and representation passports](resource-model.md) and an [identity matrix](identity-lifecycle.md). CELL, DOC and BLOCK carry the approved constraints in [ADR-001–003](../decisions/register.md).

**TO-BE vocabulary for review.** “Primitive” means a distinction needed to describe these behaviours, without implying a class or storage table. Composite objects have their own identity or lifecycle. A role is contextual. An implementation form describes a mechanism recovered from the code.

| Term | Kind | Working definition and collision to avoid |
|---|---|---|
| Document | Composite resource | Identifiable authored content with a live revision, bindings and views. A filename locates a saved representation. A tab hosts a working presentation. |
| Block | Primitive authored unit | Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts. “Block” in older code can also mean a mounted imperative object. |
| Container | Role | A Block or arrangement that holds members under stated ownership rules. Membership alone does not imply deletion rights. |
| Placement / occurrence | Structural primitive / derived role | A placement attaches content in an authored graph. An occurrence is a traversal of content in one projection. A Space surface occurrence also has arrangement-specific identity. |
| Projection | Derived representation | A selected root or object represented for a view. A saved fact projection is a different, evidence-bearing derivation. Qualify the word at the boundary. |
| Character / Cell / SPAN | Text unit / working address / DOM form | Describe the Unicode unit explicitly. A Cell represents one character instance during a materialisation and can anchor a resident standoff boundary. Legacy expanded storage is archaeological evidence. Screen Cells in Phosphor are grid positions. A mounted SPAN realises a presentation. |
| Position / Range | Primitives | A boundary and an interval in a declared coordinate system. Name inclusivity, unit, block and direction where applicable. |
| Anchor | Role | A position with affinity, or a durable locator of an object/passage. A geometric attachment point has a third lifetime. Qualify each use. |
| Selection / caret | Session state | Anchor and head in an occurrence, with direction and possibly secondary selections. A caret is a collapsed selection or insertion boundary in context. |
| Standoff property | Composite annotation | Typed meaning, value and metadata attached to an extent or point. An annotation can reference a definition. Its renderer and Entity target have different lifetimes. |
| Entity / Mention | Primitive identity / evidence | An Entity is a scoped referent with stable identity. A mention reports an authored reference at one or more source ranges. Several names may identify or describe a referent. |
| Claim / Claim Qualifier | Composite assertion / role-bearing record | An authored assertion with participants and optional evidence. A qualifier associates a qualifying Entity and role with a Claim. |
| Trait | Specialisation | CARDex counts distinct participated Claims whose typename is Trait. A display adjective alone supplies no such assertion. |
| Relationship | Semantic primitive in context | Explicit, scoped connection among referents. A placement edge, Gloss link and spatial Tether have other owners and operations. |
| Dossier | Candidate composite | A proposed independently meaningful collection of evidence or material. Contents, ownership and application boundary await a brief. |
| Portal | Composite view | Material providing access to another target such as a block, section or passage. Distinguish its durable definition from the mounted target session. |
| Waypoint / Trail | Composite resources | A Waypoint names a logical target and can retire. A Trail orders identified stops referencing Waypoints and can carry transition jottings. |
| Surface / Face | Presentation roles | A surface presents material. A face is one selectable side of a reversible presentation. A runtime managed surface can instead mean a window-owned dialog or tool. |
| Edge / Layer | Contextual roles | A material edge is a side available for attachment. A graph edge denotes a relationship. A layer can order drawing or organise editable Quill objects. |
| Attachment | Relationship role | Bind a thing to a declared owner or target. An uploaded file, passage annotation and spatial attachment each need their own lifetime and failure rules. |
| Command / Event | Interaction primitives | A command requests an operation that can be refused. An event reports input or something that occurred. State whether an event is native, provisional or committed. |
| Transaction | Behavioural primitive | A set of validated changes with an atomic publication boundary. Undo grouping and durable historical capture are related but distinct concerns. |
| Capability / permission | Scoped contract / authority | A capability exposes a supported operation for a target. Permission and current availability determine whether this caller can use it now. |
| Vault / Cavern / Space | Context, environment and resource | Vault establishes scoped storage and knowledge authority. Cavern startup establishes an active folder/session. A Scroll Space is an authored arrangement with its own binding and history. |
| Ghost | Composite authored object | Retired text or material with source provenance and optional anchors. Historical revisions and temporary undo entries have other access and lifetime rules. |

[Canonical records](../archaeology/reference-anchors/INDEX.md#a06) · [Standoff range rules](../archaeology/reference-anchors/INDEX.md#a18) · [Research records](../../src/features/scrollspace/research/model.ts) · [Trait counting](../../src/knowledge-sqlite/cardex-query.mjs) · [Material evidence](../specifications/material-grammar.md) · [Stable passports](entity-catalogue.md)

### Phase III terminology used at authority boundaries

| Term | Meaning in this investigation |
|---|---|
| Participant / qualifier | An identified incidence connects an Entity to a particular Claim. A participant fills an involvement role. A qualifier supplies scope or classification. Distinct incidences may target the same Entity. [Claim model](semantic-knowledge.md#statement) |
| Source / evidence / provenance | A source is consulted material. An evidence reference cites material for an assertion. Provenance records the origins, authorship and transformations of the assertion, source or contribution. [Evidence passport](semantic-knowledge.md#evidence) |
| Document count / workspace count | A count must name its unit and coverage. Multiple rendered occurrences, separately authored annotation segments and repeated Claim roles can produce different valid totals. [Reference list](../atlas/knowledge/interactions.md#ler) |
| Local Claim Gloss / workspace Claim / Proposition | A Document-scoped interpretive annotation, an independently authored semantic assertion and a Thesis research object have different owners. Preserve their original identities through deliberate promotion or citation. [Research interfaces](../atlas/knowledge/interactions.md) |
| Portable contribution / acceptance | A researcher may export selected material with its originating identities. Incorporating it into another workspace is a separate locally authorised act. [Reconciliation](../specifications/workspace-exchange.md#review) |

**Compositional role and relationship.** A role names how one participant takes part in a particular structure or association, such as the subject of a Figure. A relationship contract governs the compatible ends and the permitted change. A scholarly relationship assertion can itself be authored with evidence and provenance. Displaying two Blocks side by side supplies neither that assertion nor an owning edge. [Declarative relationality](../specifications/relational-contracts.md#contracts)

### Chrysalis I terminology proposed for review

A **Block entity** is an authoritative owned Block, distinct from the scholarly ENTITY referent. A **client Block ID** identifies an occurrence in its hosting context; a saved placement may preserve that key. A **relationship ID** identifies the authored edge, independently of the number of mounted occurrences reached through it. An **Application Block** stores an instance configuration; APP names its registered definition and APPSESSION its live execution. [Identity and ownership table](../specifications/chrysalis-i/types.md).

**Standoff Property / Segment.** The Document identifies the assertion and separately identifies each Block-local extent or intentional point. An ephemeral layer can reference those identities or present derived ranges. **Visual line** names a presentation-specific logical interval and measured box at a layout generation. [Chrysalis type contracts](../specifications/chrysalis-i/types.md)

**Managed Text Range / Text Layer.** A managed Text Range is an identified textual contribution with mutable placement, presentation and canonical participation. A Text Layer groups such ranges for bulk operations. Ranges may interleave in a common materialised sequence. A Standoff segment annotates an extent or gap; an independently managed marker may contribute text at that gap. [Contracts](../specifications/chrysalis-i/text-layers.md)
