# Provisional glossary

Phase II expands these terms into [resource and representation passports](resource-model.md) and an [identity matrix](identity-lifecycle.md). CELL, DOC and BLOCK carry the approved constraints in [ADR-001–003](../decisions/register.md).

**TO-BE vocabulary for review.** “Primitive” means a distinction needed to describe these behaviours, without implying a class or storage table. Composite objects have their own identity or lifecycle. A role is contextual. An implementation form describes a mechanism recovered from the code.

| Term | Kind | Working definition and collision to avoid |
|---|---|---|
| <a id="concept-document"></a>Document | Composite resource | Identifiable authored content with a live revision, bindings and views. A filename locates a saved representation. A tab hosts a working presentation. |
| <a id="concept-block"></a>Block | Primitive authored unit | Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts. “Block” in older code can also mean a mounted imperative object. |
| <a id="concept-container"></a>Container | Role | A Block or arrangement that holds members under stated ownership rules. Membership alone does not imply deletion rights. |
| <a id="concept-placement"></a>Placement / occurrence | Structural primitive / derived role | A placement records where or how identified content participates in an authored arrangement. Workspace placements can also record window geometry or stacking. An occurrence is one appearance in a projection and has its own presentation lifetime. A Space surface occurrence can have arrangement-specific identity. |
| <a id="concept-projection"></a>Projection | Derived representation | A selected root or object represented for a view. A saved fact projection is a different, evidence-bearing derivation. Qualify the word at the boundary. |
| <a id="concept-character"></a>Character / Cell / SPAN | Text unit / working address / DOM form | Describe the Unicode unit explicitly. A Cell represents one character instance during a materialisation and can anchor a resident standoff boundary. Legacy expanded storage is archaeological evidence. Screen Cells in Phosphor are grid positions. A mounted SPAN realises a presentation. |
| <a id="concept-position"></a>Position / Range | Primitives | A boundary and an interval in a declared coordinate system. Name inclusivity, unit, block and direction where applicable. |
| <a id="concept-anchor"></a>Anchor | Role | A position with affinity, or a durable locator of an object/passage. A geometric attachment point has a third lifetime. Qualify each use. |
| <a id="concept-selection"></a>Selection / caret | Session state | Anchor and head in an occurrence, with direction and possibly secondary selections. A caret is a collapsed selection or insertion boundary in context. |
| <a id="concept-standoff-property"></a>Standoff property | Composite annotation | Typed meaning, value and metadata attached to an extent or point. An annotation can reference a definition. Its renderer and Entity target have different lifetimes. |
| <a id="concept-entity"></a>Entity / Mention | Primitive identity / evidence | An Entity is a scoped referent with stable identity. A mention reports an authored reference at one or more source ranges. Several names may identify or describe a referent. |
| <a id="concept-claim"></a>Claim / Claim Qualifier | Composite assertion / role-bearing record | An authored assertion with participants and optional evidence. A qualifier associates a qualifying Entity and role with a Claim. |
| <a id="concept-trait"></a>Trait | Specialisation | CARDex counts distinct participated Claims whose typename is Trait. A display adjective alone supplies no such assertion. |
| <a id="concept-relationship"></a>Relationship | Semantic primitive in context | Explicit, scoped connection among referents. A placement edge, Gloss link and spatial Tether have other owners and operations. |
| <a id="concept-dossier"></a>Dossier | Candidate composite | Initially a proposed collection of evidence or material. The later [Dossier resource proposal](../specifications/dossier.md) assigns it an identity, revision, composition and authored navigation. A cited Document or Claim keeps its own owner. |
| <a id="concept-portal"></a>Portal | Composite view | Material providing access to another target such as a block, section or passage. Distinguish its durable definition from the mounted target session. |
| <a id="concept-waypoint"></a>Waypoint / Trail | Composite resources | A Waypoint names a logical target and can retire. A Trail orders identified stops referencing Waypoints and can carry transition jottings. |
| <a id="concept-surface"></a>Surface / Face | Presentation roles | A surface presents material. A face is one selectable side of a reversible presentation. A runtime managed surface can instead mean a window-owned dialog or tool. |
| <a id="concept-edge"></a>Edge / Layer | Contextual roles | A material edge is a side available for attachment. A graph edge denotes a relationship. A layer can order drawing or organise editable Quill objects. |
| <a id="concept-attachment"></a>Attachment | Relationship role | Bind a thing to a declared owner or target. An uploaded file, passage annotation and spatial attachment each need their own lifetime and failure rules. |
| <a id="concept-command"></a>Command / Event | Interaction primitives | A command requests an operation that can be refused. An event reports input or something that occurred. State whether an event is native, provisional or committed. |
| <a id="concept-transaction"></a>Transaction | Behavioural primitive | A set of validated changes with an atomic publication boundary. Undo grouping and durable historical capture are related but distinct concerns. |
| <a id="concept-capability"></a>Capability / permission | Scoped contract / authority | A capability exposes a supported operation for a target. Permission and current availability determine whether this caller can use it now. |
| <a id="concept-vault"></a>Vault / Cavern / Space | Context, environment and resource | Vault establishes scoped storage and knowledge authority. Cavern startup establishes an active folder/session. A Scroll Space is an authored arrangement with its own binding and history. |
| <a id="concept-ghost"></a>Ghost | Composite authored object | Retired text or material with source provenance and optional anchors. Historical revisions and temporary undo entries have other access and lifetime rules. |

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

<a id="concept-text-layer"></a>

**Managed Text Range / Text Layer.** A managed Text Range is an identified textual contribution with mutable placement, presentation and canonical participation. A Text Layer groups such ranges for bulk operations. Ranges may interleave in a common materialised sequence. A Standoff segment annotates an extent or gap; an independently managed marker may contribute text at that gap. [Contracts](../specifications/chrysalis-i/text-layers.md)

## Implementation glossary

The identifiers below are stable link targets for source comments and specifications. Coordinate examples describe the Chrysalis implementation. The historical vocabulary above retains the meanings used in earlier investigations.

<a id="term-unicode-scalar"></a>

### Unicode scalar

A Unicode code point other than a surrogate (U+D800–U+DFFF). On well-formed text, JavaScript string iteration yields one string per scalar. One visible character can contain several scalars, as in a letter followed by a combining accent.

<a id="term-utf16-unit"></a>

### UTF-16 code unit

One 16-bit element of a JavaScript string. A supplementary scalar uses two units, called a surrogate pair. String length and DOM Text offsets count units. In A😀B there are four units and three scalars.

<a id="term-text-gap"></a>

### Text gap

A boundary between successive units, including the start and end. In a Block containing n scalars, legal scalar gaps run from 0 through n. The interval [start, end) includes the scalar at start and excludes the scalar at end.

<a id="term-coordinates"></a>

### Text coordinates

A position requires a unit and an origin. A Block-local scalar gap is measured from the start of the Block. A leaf-local UTF-16 gap is measured in code units from the start of one leaf. Convert the unit and account for preceding leaves to move between them. Screen-space pixel coordinates use a separate frame.

<a id="term-leaf"></a>

### Text leaf

One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions. The leaf owns local coordinates. Its directory entry records cumulative Block-local scalar and UTF-16 ends.

<a id="term-cell"></a>

### Chrysalis Cell

A frozen object representing one materialised scalar in a particular projection. Reading a cold page creates missing objects. A surviving scalar keeps its Cell across edits in that projection. Separate projections may give it different objects.

<a id="term-page"></a>

### Directory page

A grouping used to bound local work. In CellRuns a page covers consecutive scalar slots. In Anchors it groups ordered endpoint handles with a shared base. Their capacity policies and units differ.

<a id="term-directory"></a>

### Directory

The ordered collection used to locate a leaf or page. Replacing directory entries may require recomputing cumulative ends through a suffix even though the underlying text and retained identities are unchanged.

<a id="term-affinity"></a>

### Endpoint affinity

The side of a gap an endpoint follows when text is inserted exactly there. At scalar gap g the anchor directory encodes left affinity as 2g and right affinity as 2g+1. A range’s start and end use the type’s inclusion policies to select sides.

<a id="term-anchor-handle"></a>

### Standoff anchor handle

A shared mutable endpoint owned by a Block’s anchor directory. It identifies a gap and an affinity. It can move with an edit while the records that borrow it keep the same reference.

<a id="term-property"></a>

### Standoff Property

A typed annotation recorded separately from its text. The logical Property has an ID. Its segment identifies an extent in one Block. Snapshots express its endpoints as scalar gaps at a particular state.

<a id="term-interval-tree"></a>

### Augmented interval tree

An ordered tree of endpoint pairs, each with its matching Property IDs. Each subtree also records its furthest end. Queries can prune a subtree when its ranges cannot overlap the requested span.

<a id="term-avl"></a>

### AVL balance

A binary search tree invariant requiring the heights of the two children to differ by at most one. Rotations restore this bound after an update while preserving the sorted order.

<a id="term-splice"></a>

### Text splice

One replacement described by its starting gap, the removed text and the inserted text. Counts in scalars express logical movement. UTF-16 lengths describe the underlying JavaScript strings.

<a id="term-delta"></a>

### Committed delta

The change published for one accepted revision. It identifies the target Block and the changed text or Properties, allowing subscribers to advance without rereading the entire document.

<a id="term-revision"></a>

### Owner revision

In Chrysalis the number of an accepted owner publication. Undoing an edit advances the revision even when the resulting content matches an earlier checkpoint.

<a id="term-checkpoint"></a>

### Save checkpoint

A captured content identity that can later be acknowledged by the manual-save path. Acknowledging a capture made before a newer edit can leave the owner dirty.

<a id="term-content-token"></a>

### Content token

The writer’s identity for a content state. History restores a previous token on undo. Comparing current and saved tokens gives the dirty bit without serialising a Document.

<a id="term-admission"></a>

### Admission

The boundary at which an owner checks a requested change or declaration against its current constraints. Staged state can be rejected before installation and publication.

<a id="term-publication"></a>

### Publication

Delivery of an accepted change to eligible observers. The order and lifetime of callbacks matter because an observer can synchronously read the new state.

<a id="term-registration"></a>

### Registration

A particular listener or extension entry installed with an owner. Two registrations can hold the same callback yet have distinct withdrawal handles and lifetimes.

<a id="term-owner"></a>

### Document owner

The scope used to resolve local Block IDs and share a writer, revision and history among that Document’s text editors. A reference pairs the owner ID with a local ID.

<a id="term-role"></a>

### Relationship role

The declaration governing one end of a named edge. It gives direction, edge kind, compatible peer capability and permitted cardinality. Owned roles can impose parent–child structure.

<a id="term-capability"></a>

### Capability

A named behaviour or participation a type offers. Role matching can require a peer capability. Invocation may also depend on the caller’s authority and current state.

<a id="term-placement"></a>

### Placement

In the Chrysalis structural writer, a child membership at an index in a parent’s ordered role. A staged move addresses the destination sequence after detaching the child, including earlier placements in the same assembly. For authored presentation and Workspace placement see [Placement / occurrence](#concept-placement).

<a id="term-occurrence"></a>

### Occurrence

One appearance of a Block or passage in a particular presentation. Several occurrences can point to the same authored object while retaining independent focus, selection and mounting lifetimes.

<a id="term-assembly"></a>

### Structural assembly

A plan that may create, place or retire Blocks together. Its prepared membership changes can be installed forward or in reverse by the owning writer.

<a id="term-projection"></a>

### Projection

A derived representation of authoritative state for a consumer, such as a sequence of Cells or an on-screen occurrence. A projection can own temporary objects without owning the authored content.

<a id="term-standoff"></a>

### Standoff

Storing an annotation separately from its source text and tying it to a range or point. Rendering the annotation can change without rewriting the source text.

<a id="term-oracle"></a>

### Correctness oracle

An independent way to compute an expected result, such as applying scalar edits to a plain array. Agreement tests semantics. Independent work counters and timing address cost.

<a id="term-bounded-work"></a>

### Bounded-work check

An assertion about what an operation visits, reads, writes or allocates as unrelated input grows. A matching final value alone cannot detect an unnecessary full scan.

<a id="term-qualification"></a>

### Qualification

The process of testing a specified contract or implementation against its requirements and recording evidence and limitations. A qualified result requires the applicable checks to pass. In HLA II a separate reader also tests function contracts before inspecting their bodies.

<a id="term-passport"></a>

### Passport

An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.

<a id="term-witness"></a>

### Witness

In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops. A source anchor locates the artifact at a particular repository revision. Elsewhere a “working witness” can mean the implementation or fixture used to demonstrate the claim.

<a id="term-folio"></a>

### Folio

A series of source-reading experiments. The editions test different ways to connect transcriptions, facsimiles, spatial annotations and semantic evidence.

<a id="term-iiif"></a>

### IIIF

The International Image Interoperability Framework. A Presentation Manifest describes Canvases and their painted resources. The [Folio correspondence proposal](../specifications/folio-source-correspondence.md) identifies these resources separately from PDF pages and native passages.

<a id="term-facsimile"></a>

### Facsimile

An image of a source page. Transcription coordinates and locations on the page image may need an explicit correspondence.

<a id="term-command"></a>

### Command

A request to perform an operation. A handler may reject it if the current authority, context or revision no longer permits it.

<a id="term-viewport"></a>

### Viewport

The visible area of a mounted presentation. A viewport-relative position can change on scroll even when its content-relative position stays fixed.

<a id="term-nexus"></a>

### Nexus

An operation whose simplicity, correctness or cost disproportionately affects surrounding code. A mutation or publication boundary can be a nexus when many consumers depend on its guarantees. [Nexus-Oriented Engineering](../constitution/nexus-oriented-engineering.md)

<a id="term-mutable"></a>

### Mutable

The authoring environment and SDK investigated by Project Metamorphosis. Chrysalis implements bounded trials of its proposed contracts.

<a id="term-flint"></a>

### Flint

The text editing application used as an editor-performance witness. Its typing benchmark exercises an actual mounted document in a browser.

<a id="term-ledger"></a>

### Audit ledger

The per-file record of applicable criteria, review state, verification and remaining issues for an audit.

<a id="term-folio-publication"></a>

### Authored publication

An authored work or edition read through Folio. Its text, source image and authored arrangement have their own identities. Publishing a change to observers is a separate runtime operation.

<a id="term-folder"></a>

### Filesystem directory

A folder containing named filesystem entries. Folder operations in the persistence host are subject to the local filesystem’s durability and replacement semantics.

<a id="term-authority"></a>

### State owner

The participant responsible for the authoritative version of a particular resource and for admitting changes to it. The resource can be a Document, a Claim or a tool-owned session.

<a id="term-folio-leaf"></a>

### Folio Leaf

One side of a Folio spread occupied by a source, editable publication, or other admitted material. Its placement identifies a reading position in the spread.

<a id="term-lookup-publication"></a>

### Lookup result publication

Making a provider’s results available to the active invocation. An aborted request, changed source revision or withdrawn provider can prevent a result from being used.

<a id="term-source-anchor"></a>

### Source anchor

An A-number identifying an exact repository path and symbol at the recorded revision. It locates evidence for a witness, independently of text-range anchors and browser link targets.

<a id="term-source-revision"></a>

### Repository revision

The Git commit defining the source tree under examination. An owner revision counts committed changes inside a running Document. These numbers address different histories.

<a id="term-semantic-input"></a>

### SemanticInput

The proposed field for editing a single expression as plain or annotated text. The host decides what to do with the submitted expression and accepted annotations.

<a id="term-ime"></a>

### IME composition

During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text. In the Chrysalis gateway the local draft belongs to the occurrence until a model command commits the resulting text.

<a id="term-model-status"></a>

### Model status

**AS-IS** describes a traced implementation at its stated baseline. **TO-BE** describes a proposed design. **TRANSITION** relates an existing mechanism to an outcome to preserve, reconsider or retire. Each label qualifies the surrounding model or diagram. [Modelling conventions](../atlas/modelling.md)

<a id="term-architecture-layer"></a>

### Architectural layer

A grouping of responsibilities behind an interface used by other code. The engineering directives require an identifiable responsibility and caller to justify introducing one.

<a id="term-analysis-layer"></a>

### Annotation or analysis layer

A separately identifiable group of annotations or analyses that a view can expose, hide or compare. Its source, completeness and evidence govern what the reader can infer from it.

<a id="term-coherence"></a>

### Coherence cadence

The stage or frequency at which particular derived state must agree with its authority. A writer may need coherent indexes before publishing a mutation, while geometry may wait for a frame. [Coherence Cadences](../constitution/coherence-cadences.md)

<a id="term-astra-assembly"></a>

### Astra Assembly

The project’s name for source whose compressed form conceals a significant operation’s purpose, units, decisions or effects. The [Human Legibility Engineering Standard](../constitution/human-legibility.md) requires an incoming reader to be able to recover the contract from the source.

<a id="term-cumulative-engineering-intelligence"></a>

### Cumulative Engineering Intelligence

The principle that source should preserve the engineering knowledge needed by subsequent developers. The [standard](../constitution/human-legibility.md#cumulative-engineering-intelligence) ties that obligation to the rationale, assumptions and executable evidence for each decision.

<a id="term-property-layer"></a>

### Ephemeral Property layer

A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session. Each feature can replace its own groups and release their drawing handles. A group can refer to an existing Property or a managed range. The lease owns the presentation and its lifetime. [SDK ownership and invalidation](../specifications/chrysalis-i/sdk.md#ephemeral-property-layers)
