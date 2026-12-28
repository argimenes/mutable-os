# Mutable glossary

Use the [confirmed domain foundations](domain-foundations.md) for Mutable's core concepts and the implementation entries below for current code. The dated architectural proposals retain their original status. Phase II expands these terms into [resource and representation passports](resource-model.md) and an [identity matrix](identity-lifecycle.md). CELL, DOC and BLOCK carry the approved constraints in [ADR-001–003](../decisions/register.md).

**TO-BE vocabulary for review.** “Primitive” means a distinction needed to describe these behaviours, without implying a class or storage table. Composite objects have their own identity or lifecycle. A role is contextual. An implementation form describes a mechanism recovered from the code.

| Term | Kind | Working definition and collision to avoid |
|---|---|---|
| <a id="term-presentation-effect"></a>Presentation effect | Presentation contract | Potential consequence of a contribution, such as paint, text metrics, spatial flow or compositing. Effective damage depends on the declarations that actually win in an occurrence. |
| <a id="term-geometry-dependency"></a>Geometry dependency | Presentation contract | A consumer's requirement for valid measured coordinates. A retained SVG stroke consumes local text fragments even when changing its colour leaves glyph metrics intact. |
| <a id="term-scholarly-convention-binding"></a>Scholarly convention binding | Authored metadata | A versioned identifier retaining the interpretation context of an assertion across changes of Cabinet, reader and appearance. |
| <a id="term-plum"></a>Plum | Engineering vocabulary | An especially successful observed behaviour whose workload and measurements should be retained through later changes. Fast Document opening and responsive typing are the I-B examples. |
| <a id="concept-application"></a>Application | Compositional concept and runtime participant | The BlockGraph permits the idea of an ApplicationBlock within another Block or a serialised composition. In the current runtime a definition registers a starter, and each running instance owns its own lifetime, optional Window, operations and private state. Resources and presentations retain separate identities. General ApplicationBlock composition and serialisation remain design possibilities beyond these runtime contracts. |
| <a id="concept-resident-service"></a>Resident Service | Application role | A registered Application whose ready capability factories remain available independently of the selected Workspace and its consumers. |
| <a id="concept-service-gateway"></a>Service Gateway | Contract provider | A resident Application negotiates domain access through established authorities. This sense is separate from the editor's input gateway. |
| <a id="concept-agent-execution"></a>Agent execution | Scoped participation | One bounded invocation of a registered provider, with independently expiring data access and result delivery. |
| <a id="concept-agent-proposal"></a>Agent proposal | Derived state | An attributed suggestion eligible for review within its source and task scope. A later authoring operation admits the annotation and manual Save acknowledges storage. |
| <a id="concept-document"></a>Document | Logical container | A Document is a bounded authored BlockGraph constituted by a DocumentBlock, which is its root Block. The Document's identity is the identity of that DocumentBlock, independent of its title, filename, placement or presentation. Its title names it and a filename locates a filesystem representation. An empty or memory-only Document is still a Document. [Authorial decision](../verification/exegesis-i/foundational-acceptance.md#document-identity-and-supersession) |
| <a id="concept-owner-qualified-identity"></a>Owner-qualified Identity | Logical address | A Block's optional OwnerGUID and its local GUID together identify it. A null OwnerGUID denotes an independently identified Block. Ownership is distinct from structural parentage, presentation and storage. |
| <a id="principle-morphogenesis"></a>Morphogenesis | Future programme and principle | Deliberate metamorphosis can add independently authored Forms. The Morphic Trail is cultivable authored lineage. Form switching recalls authored state separately from Undo or explicit State Transformation. |
| <a id="concept-block"></a>Block | Unit of composition | Can encapsulate content, intrinsic behaviour and presentation, with shared infrastructure available through contracts. Content equivalence, identifier continuity and a transclusion binding describe different relationships. “Block” in older code can also mean a mounted imperative object. |
| <a id="concept-container"></a>Container | Role | A Block or arrangement that holds members under stated ownership rules. Membership alone does not imply deletion rights. |
| <a id="concept-window"></a>Window | Presentation container | The host admits its identity and lifetime. Creation alone supplies neither an Application nor a Document operation. |
| <a id="concept-working-instance"></a>Working instance | Authoring lifetime | One admitted editor state, history and checkpoint. Independent Opens preserve logical identity while separating these lifetimes. |
| <a id="concept-clone"></a>Clone | Independent derivation | Reproduces owned content under a new authored boundary. Neither side depends on the other's continued existence. |
| <a id="concept-lineage"></a>Lineage | Historical relation | Identifies origin even if the progenitor is no longer resolvable. It grants no live participation. |
| <a id="concept-synchronisation"></a>Synchronisation | Scoped operation | Propagates eligible changes under separate authority. It establishes neither provenance nor general permission. |
| <a id="concept-placement"></a>Placement / occurrence | Structural primitive / derived role | A placement records where or how identified content participates in an authored arrangement. Workspace placements can also record window geometry or stacking. An occurrence is one appearance in a projection and has its own presentation lifetime. A Space surface occurrence can have arrangement-specific identity. |
| <a id="concept-projection"></a>Projection | Derived representation | A selected root or object represented for a view. A saved fact projection is a different, evidence-bearing derivation. Qualify the word at the boundary. |
| <a id="concept-character"></a>Character / Cell / SPAN | Text unit / working address / DOM form | Describe the Unicode unit explicitly. A Cell represents one character instance during a materialisation and can anchor a resident standoff boundary. Legacy expanded storage is archaeological evidence. Screen Cells in Phosphor are grid positions. A mounted SPAN realises a presentation. |
| <a id="concept-position"></a>Position / Range | Primitives | A boundary and an interval in a declared coordinate system. Name inclusivity, unit, block and direction where applicable. |
| <a id="concept-anchor"></a>Anchor | Role | A position with affinity, or a durable locator of an object/passage. A geometric attachment point has a third lifetime. Qualify each use. |
| <a id="concept-selection"></a>Selection / caret | Session state | Anchor and head in an occurrence, with direction and possibly secondary selections. A caret is a collapsed selection or insertion boundary in context. |
| <a id="concept-standoff-property"></a>Standoff property | External mark | An intention anchored by reference to an extent or point independently of the content hierarchy. A mark can be authored or temporary and can overlap other marks. An authored mark belongs to its Document. Where it has a graph representation, independent graph associations have their own authority. |
| <a id="concept-entity"></a>Entity / Mention | Primitive identity / evidence | An Entity is a scoped referent with stable identity. A mention reports an authored reference at one or more source ranges. Several names may identify or describe a referent. |
| <a id="concept-claim"></a>Claim / Claim Qualifier | Statement / role-bearing record | A factum can be authored directly in the graph, including disputed or fictional material. It admits n-ary participation and optional evidence and context. A qualifier associates a qualifying Entity and role with a Claim. Authoring Actors and entities participating in the statement have separate roles. |
| <a id="concept-trait"></a>Trait | Claim specialisation | A statement characterising a subject through a Concept. Historical context and evidence can enrich it. In CARDex, Trait counts concern identified participated Claims of that typename. A display adjective alone supplies no such statement. |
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
| <a id="concept-cabinet"></a>Cabinet | Persistent filesystem home | An ordinary local directory containing a `.mutable` system directory. Authored media uses ordinary files and folders. Mutable manages their native consistency under [Cabinet Sovereignty](#principle-cabinet-sovereignty). |
| <a id="concept-adoption"></a>Adoption | Storage operation | Copy or convert an external file and its dependent assets into the active Cabinet and establish a verified binding. The original stays untouched. |
| <a id="concept-vault"></a>Vault / Cavern | Retired terminology | Historical names for storage or startup scope. Cabinet is the definitive replacement. A Scroll Space remains a distinct authored arrangement with its own binding and history. |
| <a id="term-geometry-demand"></a>Geometry demand | Occurrence-owned measurement request | A renderer or component requests fragments for projected text. A raw component lease is pinned to Block-local scalar gaps at one source revision and mount. Coincident projected UTF-16 intervals can share a physical image. |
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

### Transclusion terminology

| Term | Meaning |
|---|---|
| <a id="term-originator"></a>Originator | An authored Block eligible to be followed by a dependent Echo. Its own writer holds authorial authority. |
| <a id="term-echo"></a>Echo | A dependent live connection to an Originator. Its authored receiving binding, when present, persists the qualified source by reference. The connection and the source content have separate lifetimes. [EchoPersistenceByReference](../semanticon/blocks/source-bindings/contract.xml#EchoPersistenceByReference) |

### Ontogenesis I terminology

The [Ontogenesis I commission](../verification/ontogenesis-i/commission.md#2-semantic-vocabulary) supplies these meanings for discovery. Implementation guarantees and the disposition of any proposed Gateway are recorded in the [discovery review](../verification/ontogenesis-i/README.md).

| Term | Meaning |
|---|---|
| <a id="concept-ontogenesis"></a>Ontogenesis | Bringing a runtime individual into existence. An individual can re-enter runtime with its existing identity. |
| <a id="term-typology"></a>Typology | Classification determining structural and behavioural capabilities. In Chrysalis a versioned Block registry key resolves its declared capabilities and relationship roles. [Typology discovery](../chrysalis-i/sdk/registration.ts) exposes a detached metadata snapshot before admission. Readiness and permission to act require their own authority. |
| <a id="term-identification"></a>Identification | Establishing an individual’s identity. Retaining an established identifier and allocating a fresh identifier serve different intents. |
| <a id="term-identity-qualification"></a>Identity qualification | Giving a local identity its logical ownership context. See [owner](#term-owner) and [Block](#concept-block). Semantica [qualification](#term-qualification) gathers evidence about an obligation. |
| <a id="term-composition"></a>Composition | Assembling constituents into a coherent structure under the applicable [relationship roles](#term-ownership-membership). |
| <a id="term-reconstitution"></a>Reconstitution | Bringing a previously serialised individual into runtime existence with its established identity. |
| <a id="term-derivation"></a>Derivation | Creating a new individual from an existing individual. The applicable policy governs identity, references and provenance. |
| <a id="term-hoisting"></a>Hoisting | An appropriate host admitting an existing individual. Logical ownership, residency, activation and [presentation](#rendering-and-presentation) have their own conditions. |
| <a id="term-independent-block"></a>Independent Block | A live Block with a null domain owner and its own issued writer. |
| <a id="term-block-adoption"></a>Block adoption | Admission of an independent Block into a Document's ownership. The individual retains its Block ID, gains a qualified address and uses the receiving writer. In the one-way transfer, the independent writer retires and receiving history can retire or restore the adopted membership. Cabinet [Adoption](#concept-adoption) is a storage operation. |

<a id="term-loom"></a>**Loom** is the local Gateway for explicit creation and reconstitution. The Loom I review candidate covers independent singleton creation and native Document admission. **Weaving** remains a proposed name for an invocation. [Loom I design](../verification/loom-i/design.md)

## Semantica glossary

<a id="concept-semantic-triangulation"></a>

### Semantic Triangulation

Reciprocal inquiry into a consequential concept through multiple perspectives, such as its purpose, behaviour, boundaries and history. Contributors use these perspectives to expose differences in understanding and preserve significant misunderstandings and their remedies in the project's shared semantic knowledge. [Constitutional principle](../constitution/principles.md#principle-of-semantic-triangulation)

<a id="principle-primacy-of-local-persistence"></a>
**Primacy of Local Persistence.** An eligible native Save preserves recoverable authored data despite validation or secondary publication failure. The file receipt and index coverage belong to different authorities. [Constitution](../constitution/principles.md#primacy-of-local-persistence)

<a id="principle-block-universality"></a>
**Block Universality.** An independently meaningful Document constituent is a Block. Its role, ownership and access remain distinct. [Constitution](../constitution/principles.md#block-universality)

<a id="principle-representation-reuse"></a>
**Representation Reuse** is the economic principle of reusing the result of a read, decode, admission or transformation when its provenance, authority, fidelity and lifetime satisfy the next operation. Justify equivalent repeated work by the actual caller and boundary. [Principle](../constitution/principles.md#representation-reuse)

<a id="principle-residency-before-reconstruction"></a>
**Residency Before Reconstruction** is the acquisition principle of checking for an eligible resident or in-flight representation before another retrieval or reconstruction. Identity and residency confer no new authority or retention requirement. [Principle](../constitution/principles.md#residency-before-reconstruction)

<a id="principle-cabinet-sovereignty"></a>
**Cabinet Sovereignty.** Mutable manages native Documents, Graph data and derived indexes in a Cabinet. Import and export are the explicit boundaries with other applications. Managed consistency includes targeted storage admission, integrity and recovery. [Constitution](../constitution/principles.md#cabinet-sovereignty)

<a id="principle-architectural-mandate"></a>

### Architectural Mandate

The human architect's disposition of substantial inferred architectural work or obligations. A contributor explains the concrete need, alternatives, costs and risk of deferral. Established obligations continue to govern ordinary work. [Constitutional principle](../constitution/principles.md#principle-of-architectural-mandate)

<a id="principle-explicit-instrument-awareness"></a>

### Explicit Instrument Awareness

An extension may specialise its presentation or behaviour for a fundamental Instrument through a stable, explicit contract. Application and extension implementations remain independent, and Core stays independent of their identities and private state. For example, an annotation type may contribute a label through the Annotation Drawer's declared contract. [Constitutional principle](../constitution/principles.md#explicit-instrument-awareness)

<a id="principle-semantic-non-entailment"></a>

### Semantic Non-Entailment

Shared representation, behaviour, structure or capability requires independent grounds before it can support a claim of shared identity, ownership, authority, lifetime or obligations. The same discipline applies to inferences from internal encoding to intended public meaning. [Constitutional principle](../constitution/principles.md#semantic-non-entailment)

<a id="term-register-of-misunderstandings"></a>

### Register of Misunderstandings

A record of evidenced mistaken beliefs, explanatory commentary and authorised corrections. Each entry retains its evidence and links to the definition or decision that governs the corrected meaning. [Register and taxonomy](../semantica/misunderstandings.xml)

<a id="term-representation-contract"></a>
**Representation Contract** describes what a representation can supply to a consumer, given its referent, form, generation, authority, environment, fidelity, admission evidence and eligible lifetime. [Resource passport extension](resource-model.md#representation-contract)

<a id="term-semantic-input-output"></a>
**Semantic input or output** is a representation, guarantee, effect or meaningful absence required or supplied at an operation's coherence point. Its scope follows the architectural caller and authority. [Flow convention](representation-flow.md#operation-contract)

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

A boundary between successive units, including the start and end. In the current Chrysalis SDK, a Block containing n scalars has legal scalar gaps from 0 through n. The interval [start, end) includes the scalar at start and excludes the scalar at end. The intended ordinary Standoff gap is between logical characters. [Cell and character positions](domain-foundations.md#cell-and-character-positions)

<a id="term-coordinates"></a>

### Text coordinates

A position requires a unit and an origin. A Block-local scalar gap is measured from the start of the Block. A leaf-local UTF-16 gap is measured in code units from the start of one leaf. Convert the unit and account for preceding leaves to move between them. Screen-space pixel coordinates use a separate frame.

<a id="term-leaf"></a>

### Text leaf

One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions. The leaf owns local coordinates. Its directory entry records cumulative Block-local scalar and UTF-16 ends.

<a id="term-cell"></a>

### Chrysalis Cell

The current Chrysalis Cell projection gives a reader a stable way to refer to one occurrence of a Unicode scalar as surrounding text changes. For example, the two equal letters in “aa” have separate identities. A projection represents each requested identity with a frozen object. Reading a missing slot creates the remaining missing objects in its bounded page. After an edit the same page can contain old identities and unmaterialised slots. A surviving scalar keeps its Cell across edits in that projection. Separate projections may give it different objects. The domain Cell abstracts a logical character occurrence and has ephemeral identity. [Cell and character positions](domain-foundations.md#cell-and-character-positions) · [Register of Misunderstandings](../semantica/misunderstandings.xml)

<a id="term-cell-run"></a>

### Cell Run

A detached observation of an ordered linguistic span and its measured [logical characters](domain-foundations.md#cell-and-character-positions). The live presentation inspection returns word, sentence or targeted word-at images on explicit demand in one eligible Measure reaction. Each image contains the run text and each character's exact value, UTF-16 code-unit length and rectangle in unscaled CSS pixels from the [occurrence's](#term-occurrence) SVG origin. The enclosing result carries the admitted source revision or a typed unavailable outcome. A retained observation describes the original Measure reaction. [Accepted contract](../verification/annotation-dial-i/proportional-sizing/contract.md) · [Qualification and provenance](../verification/annotation-dial-i/proportional-sizing/acceptance.md)

<a id="term-page"></a>

### Directory page

A grouping used to bound local work. In CellDirectory a page covers consecutive scalar slots. Earlier code called this same partition a Cell run. The accepted presentation [Cell Run](#term-cell-run) describes linguistic and measured content. A PDF source run instead identifies reconstructed text from an extraction item. In Anchors it groups ordered endpoint handles with a shared base. Their capacity policies and units differ.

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

A typed semantic identity recorded separately from its text. In Chrysalis its header belongs to a Block or a Document. Each identified segment targets one Block and carries a nonempty range or an intentional point. The Document writer coordinates edits across the participating Blocks.

<a id="principle-authorial-agency"></a>

### Authorial Agency over Semantic Infallibility

The author may make and change fallible intellectual commitments within existing authority and native integrity. [Authorial Agency](../constitution/principles.md#authorial-agency-over-semantic-infallibility)

<a id="term-zwa"></a>

### Zero-width annotation (ZWA)

A [Standoff Property](#term-property) anchored through an intentional point [Segment](#term-segment) at a real Block-local [text gap](#term-text-gap) with admitted affinity. A visible marker adds no scalar. The target and the annotation retain their respective identities.

<a id="term-label-specification"></a>

### Label specification

An optional presentation choice for a point. The author may supply a literal or designate a reactive derivation. Its output neither identifies the annotation nor edits source text.

<a id="term-annotation-domain"></a>

### Annotation domain

A distinguished population of eligible annotations within an authorised scope for observation and optional labelling. Membership and applicable order are independent of display. These [semantic distinctions](../verification/gloss-mode-local-references-i/domains.alg.md) prescribe no stored group or registration format.

<a id="term-evaluation-generation"></a>

### Evaluation generation

A transient identity for a continuously proved set of permitted inputs to one compatible derivation in one Open. It can span many [owner revisions](#term-revision) and can expire without a new revision. Lost continuity or withdrawn demand ends that identity. Restoring the same input later cannot revive it. [Reactive admission](../verification/gloss-mode-local-references-i/domains.alg.md#demand-and-causal-order)

<a id="term-block-property"></a>

### Block Property

A registered descriptor attached to a whole Block. Its stable instance ID belongs to the Block's direct descriptor sequence, and its versioned type defines its value and eligible scopes. A Workspace placement can own a separate override. The registered cascade identifies which contribution wins for one occurrence and where it came from. Its units depend on the registered value, such as CSS pixels for font size. [SDK contract](../specifications/chrysalis-i/sdk.md)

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

In Chrysalis the number of an accepted owner publication. Undoing an edit advances the revision even when the resulting content matches an earlier checkpoint. A canonical Entity-search revision is a persisted Cabinet row-change counter for query-relevant Entity and eligible Alias fields. It can signal that a predicate needs reevaluation while the predicate's meaning and an explicit choice remain unchanged. [Semantic Locality of Invalidation](../constitution/principles.md#semantic-locality-of-invalidation).

<a id="term-document-authority"></a>

### Document authority

A resident owner’s right to admit and replay changes and its live view of revision, history and dirty state. A Text Block editor addresses a particular member through this authority. An actor lease restricts which operations its holder can invoke.

<a id="term-replay-hold"></a>

### Replay hold

An obligation owned by a reversible membership change to keep a node restorable. Undo and redo transfer an entry between stacks with the same hold. Releasing its last hold permanently closes an inactive editor.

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

The scope used to resolve local Block IDs. A reference pairs the owner ID with a local ID. Text editors in the same working instance share its writer, revision and history. Independent Opens preserve authored IDs without sharing that writer.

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

A scholarly Application for opening Folio Documents and importing PDFs. The historical experiments inform the [recovery design](../semanticon/applications/folio/intent.md). A Spread composes the source and the editable publication. Their available manifestations appear side by side by default.

<a id="term-marginality"></a>

### Marginality

An [authored topology](../semanticon/blocks/typology-and-composition/marginality.md) placing a Block or composition in relation to a principal context. Marginal Blocks can themselves have marginalia. A Gloss target, a physical margin and a temporary visual connection have independent meanings.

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

<a id="term-deferred-reaction"></a>

### Deferred reaction

A consumer-owned callback offered to a shared scheduling scope for Layout, Measure or Paint. The consumer retains the accumulated damage. Its scope, phase and key identify equivalent pending work. Temporal Coherence through Deferred Reactions coordinates these callbacks across independent consumers. [CC02 service contract](../specifications/chrysalis-i/services.md#temporal-coherence-through-deferred-reactions)

<a id="term-astra-assembly"></a>

### Astra Assembly

The project’s name for source whose compressed form conceals a significant operation’s purpose, units, decisions or effects. The [Human Legibility Engineering Standard](../constitution/human-legibility.md) requires an incoming reader to be able to recover the contract from the source.

<a id="term-cumulative-engineering-intelligence"></a>

### Cumulative Engineering Intelligence

The principle that source should preserve the engineering knowledge needed by subsequent developers. The [standard](../constitution/human-legibility.md#cumulative-engineering-intelligence) ties that obligation to the rationale, assumptions and executable evidence for each decision.

<a id="term-property-layer"></a>

### Ephemeral Property layer

A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session. Each feature can replace its own groups and release their drawing handles. A group can refer to an existing Property or a managed range. The lease owns the presentation and its lifetime. [SDK ownership and invalidation](../specifications/chrysalis-i/sdk.md#ephemeral-property-layers)

<a id="term-state-topology"></a>

### State topology

The relationships among the pieces of state that make a component work. For each group, identify the authority, dependencies, readers, writers, lifetime and coherence boundary. A graph's current membership and its reservation of a Block identity for the runtime’s lifetime answer different questions after retirement. [Foundational passports](../atlas/data-structure-passports.md)

<a id="term-design-inspectability"></a>

### Design Inspectability

The ability to assess the engineering choices behind behaviour from the organisation of the implementation and the reasoning kept with it. A reader can locate where a guarantee is established, trace how collaborators depend on it and judge the cost and consequences of changing it. [Engineering standard](../constitution/human-legibility.md)

## Implementation verbs

Use these verbs at the point where the named effect actually occurs. A compound name can make a conditional effect explicit, as in getOrMaterialiseCell. The Result column describes the guarantee a reader can reasonably infer at a call site.

| Preferred verb | Result and boundary | Mutable example |
|---|---|---|
| <a id="verb-get"></a>Get | Retrieve an existing value. Say when absence is possible. Name any materialisation or acquisition the read can trigger. | getOrMaterialiseCell distinguishes a retained identity from filling a missing slot. |
| <a id="verb-find"></a>Find | Locate a value or a position using a search. State the missing-value result or insertion position. | A page-index search returns a directory position; a search for authored content can miss. |
| <a id="verb-create"></a>Create | Construct a new resource, object or identity. Specify its owner and whether it has been installed. | A detached graph node awaits admission. |
| <a id="verb-materialise"></a>Materialise | Give an implicit value a concrete representation, potentially allocating objects that will be reused. | A Cell page materialises previously empty scalar slots. |
| <a id="verb-prepare"></a>Prepare | Build a proposed change against specified current state. Readers still observe the installed state. Preparation can allocate and charge diagnostics. | Preparing a text replacement returns its inserted scalar count and an installer. |
| <a id="verb-install"></a>Install | Make a prepared or admitted change effective at its owner. Describe the generation and ordering requirements. | Install the text and matching coordinate index before notifying observers. |
| <a id="verb-reconcile"></a>Reconcile | Bring dependent state into agreement with its authority. Name the authority or triggering change and the identities that must survive. | Reconcile Cell pages after the editor commits a text replacement. |
| <a id="verb-acquire"></a>Acquire | Obtain a resource, lease or entitlement with a lifetime obligation. Name the release path and sharing rules. | Acquiring an editor lease can keep an already resident Document alive. |
| <a id="verb-release"></a>Release | Relinquish a reference, lease or subscription owned by the caller. Other holders can remain. | Releasing Cell pages drops directory ownership; external Cell references remain usable. |
| <a id="verb-dispose"></a>Dispose | End the named object's usable lifetime and perform its owned cleanup. Specify subsequent access and repeated-call behaviour. | Disposing an owner closes its active views and channels. |
| <a id="verb-convert"></a>Convert | Express the same value in another representation. Name both units or use a sourceToDestination name. | Convert a scalar gap into a UTF-16 gap using the leaf's supplementary positions. |
| <a id="verb-translate"></a>Translate | Move coordinates by an offset or map them between declared frames. Name the source, destination or displacement. | Translating an anchor suffix shifts encoded endpoint keys while preserving handles. |
| <a id="verb-invalidate"></a>Invalidate | Mark derived information unusable after its assumptions changed. Describe what must happen before reuse. | Invalidate retained geometry after a change of layout. |
| <a id="verb-publish"></a>Publish | Make a result or an installed change visible to its consumers. Specify audience, ordering and synchronous access window. | The writer publishes the new owner revision after installing a mutation. |
| <a id="verb-require"></a>Require | Resolve a dependency or verify a precondition, rejecting the operation on failure. | Resolving a live Block rejects a retired reference. |
| <a id="verb-notify"></a>Notify | Deliver an event to eligible registered listeners. Specify withdrawal and callback failure behaviour. | A Channel iterates the eligible registrations for one publication. |

## Coordinates, identities and ownership

<a id="term-scalar-index"></a>

### Scalar index

The zero-based index of an existing Unicode scalar. A Block with n scalars admits element indices 0 through n−1 and gap positions 0 through n. An offset measures a displacement from a declared origin in a declared unit. A Cell slot is a page-local array index. A rendered grapheme may contain multiple scalars. [Text gaps](#term-text-gap) · [UTF-16 units](#term-utf16-unit)

<a id="term-grapheme"></a>

### Grapheme cluster

One user-perceived text element, potentially composed of several Unicode scalars, such as a base letter and combining accent. Browser editing and layout may operate on these clusters while canonical range arithmetic counts scalars.

<a id="term-cell-page"></a>

### Cell page

A bounded interval of consecutive scalar slots in one derived Cell directory. The historical CellRuns class used “run” and “page” for this same partition. The current implementation uses “page”. An optional slot array can contain retained Cell identities and holes after an insertion. When a reader requests a missing Cell, the directory reads the page's authoritative text once and fills the missing slots. The I1-C comparison assessed sequential and random reads, reference copies and allocation across four representations. [Cell directory](../chrysalis-i/core/cell-directory.ts) · [I1-C comparison](../chrysalis-i/CONSOLIDATION.md)

<a id="term-object-identity"></a>

### Object identity and handles

Two references can designate the same live object even after its address within an ordered sequence changes. A handle gives a consumer a way to refer to an object or capability over its specified lifetime. An authored numeric ID can survive serialization. A Cell reference lives in one projection. An Anchor handle is shared by live endpoints and must be detached when its final borrower leaves. A standoff segment identifies an annotation extent in a Block; a text leaf owns a bounded string and its conversion index. [Standoff Property](#term-property) · [Text leaf](#term-leaf) · [Anchor handle](#term-anchor-handle)

<a id="term-render"></a>

### Rendering and presentation

Rendering produces a visible representation, for example DOM text and highlights. Presentation includes the occurrence, selection, mounting and input context in which rendering takes place. Materialising a Cell produces an addressable scalar identity and has no obligation to render anything.

## Additional implementation terminology

These identifiers resolve the short definitions beside the code. The component name qualifies terms that have different meanings in the desktop, Folio and measurement tools.

### A

| Term | Meaning in this implementation |
|---|---|
| <a id="term-abort-signal"></a>Abort signal | Request lifetime checked by the lookup registry. |
| <a id="term-acknowledgement"></a>Acknowledgement | The storage adapter’s report that an accepted replacement reached its durability boundary. The folder adapter acknowledges after synchronising both the new file and its directory entry. |
| <a id="term-active-tab"></a>Active tab | Occurrence-local choice of which child to mount. |
| <a id="term-advance"></a>Advance | Move in logical reading order. |
| <a id="term-aggregate"></a>Aggregate | In the qualification piece tree, a cached total over a node and its descendants. Separate totals in Unicode scalars and UTF-16 code units allow conversion without reading the intervening text. |
| <a id="term-alias"></a>Alias | Searchable alternate name for a command. |
| <a id="term-ambient-type"></a>Ambient type | A declaration supplied by the compiler environment, such as DOM or Node globals. |
| <a id="term-app-root"></a>App root | Mount point for the desktop shell. |
| <a id="term-application-session"></a>Application session | Running provider instance for a Document. |
| <a id="term-asset-lease"></a>Asset lease | A managed-store transaction used to stage, publish and finish retained bytes or abort on failure. |
| <a id="term-animation-frame"></a>Animation frame | A browser rendering opportunity. Chrysalis uses a requestAnimationFrame callback to coalesce repairs for queued annotation IDs before painting. |
| <a id="term-annotation-id"></a>Annotation handle | Positive numeric identity used by the runtime for a property or segment. |
| <a id="term-annotation-membership"></a>Annotation membership | A scalar contributes to a mark exactly when its membership set contains that ID. |
| <a id="term-atlas-pane"></a>Atlas pane | One independently selected and scrolled set of tabs in the Atlas browser. |

### B

| Term | Meaning in this implementation |
|---|---|
| <a id="term-band"></a>Band | In the Chrysalis range inspector, a display group spanning twenty consecutive positive mark IDs. Empty ID slots still belong to the same band. |
| <a id="term-baseline"></a>Baseline | A comparison input or measurement recorded before changing the condition under study. |
| <a id="term-binding"></a>Binding | Filename and token for compare-and-replace storage. |
| <a id="term-board-card"></a>Board card | A pinned document identified by its repository path, positioned in integer grid cells. |
| <a id="term-bounds"></a>Bounds | CSS-pixel rectangle plus stacking order. |
| <a id="term-browser-condition"></a>Browser condition | Package export variant used by the desktop (including Solid). |
| <a id="term-browser-entry"></a>Browser entry | Desktop module from which the bundler follows imports. |
| <a id="term-burst"></a>Burst | Repeated synchronous insert/delete cycles without waiting between calls. |

### C

| Term | Meaning in this implementation |
|---|---|
| <a id="term-candidate"></a>Candidate | Display label and annotation type returned for a query. |
| <a id="term-candidate-lifetime"></a>Candidate lifetime | Validity of a lookup result through commit. |
| <a id="term-caption-write"></a>Caption write | One instrumented assignment to CharacterData.data on a node whose grandparent is LI in the I1-C mounted workload. It counts assignments regardless of whether the string changed. |
| <a id="term-capture"></a>Capture | Detached selection, target and version for one invocation. |
| <a id="term-captured-invocation"></a>Captured invocation | The target and selection against which a tool was opened. |
| <a id="term-cardex"></a>CARDex | The research workbench used to inspect scholarly entities and claims. |
| <a id="term-cardinality"></a>Cardinality | Minimum and maximum relationship count. |
| <a id="term-caret-target"></a>Caret target | Mounted participant that accepts focus. |
| <a id="term-catalogue"></a>Catalogue | A read-only projection of the Markdown documents in the selected checkout, including their headings, links and collections. |
| <a id="term-cavern-identity"></a>Cavern identity | The identifier that scopes managed asset references and the active vault session. |
| <a id="term-cdp"></a>CDP | Chrome DevTools Protocol. The browser qualification client uses it to request garbage collection, inspect measured heap bytes and deliver browser input events. |
| <a id="term-chunk"></a>Chunk | In the Atlas build, an emitted JavaScript module containing shared or separately loaded code. TextBuffer’s historical chunksMade counter uses “chunk” for a newly allocated text leaf. |
| <a id="term-citation-neighbourhood"></a>Citation neighbourhood | The documents linked to or from the selected document. |
| <a id="term-cited-source"></a>Cited source | A repository path linked by a catalogue document, inspected through the local source API. |
| <a id="term-cold-restart"></a>Cold restart | A new server process and browser session reading the same temporary folder. |
| <a id="term-collection"></a>Collection | A group of documents derived from their directory under metamorphosis. |
| <a id="term-commit"></a>Commit | An accepted change becomes effective at its owner. In the desktop drag handler this transfers the final rectangle from preview into Workspace state; storage acknowledgement is a separate event. |
| <a id="term-compaction"></a>Compaction | Build a fresh buffer from the current text, releasing references to previously retained edits. |
| <a id="term-composite"></a>Composite | Mounted Block containing role children. |
| <a id="term-compound-edit"></a>Compound edit | Multiple coordinated primitives admitted as one reversible change. |
| <a id="term-content"></a>Content | Ordered Document membership. |
| <a id="term-content-delivery"></a>Content delivery | Notification of a committed edit to a Block subscriber. |
| <a id="term-continuation"></a>Continuation | A second or subsequent frame displaying another slice of the same canonical text block. |
| <a id="term-contribution"></a>Contribution | Descriptive fields owned by one provider. |
| <a id="term-control"></a>Control | A reference condition held fixed for a comparison. The I1-C archive harness loads the pinned original I1 package as its control. |
| <a id="term-cycle"></a>Cycle | In the public editor benchmark, one insertion, the deletion that reverses it, and one intersection query spanning ten scalars. The work denominator includes all three operations. |

### D

| Term | Meaning in this implementation |
|---|---|
| <a id="term-document-link-anchor"></a>Document link anchor | A named destination inside a document, such as a heading ID or an explicit reference marker. |
| <a id="term-declaration-fixture"></a>Declaration fixture | Independent SDK consumer checked at compile time. |
| <a id="term-definition"></a>Definition | Reusable application starter keyed by a versioned name. |
| <a id="term-delegate"></a>Delegate | Request an enclosing decision. |
| <a id="term-delivery"></a>Delivery | A committed notification passed to a subscriber. |
| <a id="term-dense-distribution"></a>Dense distribution | Marks placed across a small central region, forcing many overlaps at the edit gap. |
| <a id="term-descriptor"></a>Descriptor | A registered command’s argument and action contract. |
| <a id="term-desk"></a>Desk | Relative coordinate frame for Window panes. |
| <a id="term-desktop"></a>Desktop | Browser client of the local Workspace host. |
| <a id="term-desktop-session"></a>Desktop session | Open HTTP response carrying the capability token for file requests. |
| <a id="term-directional"></a>Directional | In the topology laboratory, the directional grid policy chooses neighbours by physical row and column. A logical reading direction may instead follow authored order. |
| <a id="term-disposition"></a>Disposition | A synchronous routing result. |
| <a id="term-dist-i2"></a>dist/i2 | Static directory served by the local host. |
| <a id="term-divergent-edit"></a>Divergent edit | A new edit after Undo that abandons the prior redo branch. |
| <a id="term-document-dto"></a>Document DTO | The in-memory block tree passed to the native codec before serialization. |
| <a id="term-dom"></a>DOM | Browser interfaces needed by HTML projections. |
| <a id="term-domain"></a>Domain | Block whose navigation policy is deciding a step. |
| <a id="term-durable-bytes"></a>Durable bytes | File contents read independently from disk after an explicit Save. |
| <a id="term-window-pane"></a>Desktop pane | Absolutely positioned Window occurrence. |
| <a id="term-digest"></a>Digest | An identifier computed from exact bytes. A changed PDF or evidence file has a different identity. |

### E

| Term | Meaning in this implementation |
|---|---|
| <a id="term-edge"></a>Edge | Ordered relationship from a subject Block to a qualified target in a persisted graph. A module dependency edge instead records an import between source files. |
| <a id="term-module-dependency"></a>Module dependency edge | A directed import, re-export or supported dynamic import from one program module to another. The boundary test follows these edges from public entry points. |
| <a id="term-eligible-update"></a>Eligible update | In the I1-C browser fixture, explicit Property changes (or predecessor mark changes and touches) observed across the edit stream, multiplied by the number of mounted clients. This is an eligibility estimate; DOM calls are measured independently. |
| <a id="term-entry"></a>Entry | Descending a policy-nominated child path. |
| <a id="term-entry-point"></a>Entry point | Supported package import path. |
| <a id="term-ephemeral-port"></a>Ephemeral port | A local port allocated by the OS for this launch. |
| <a id="term-epoch"></a>Epoch | Identity of one load. |
| <a id="term-esm"></a>ESM | Browser JavaScript module output. |
| <a id="term-excerpt"></a>Excerpt | One-child citation Block. |
| <a id="term-explicit-change"></a>Explicit change | An entry in the published properties or predecessor marks collection. |
| <a id="term-extraction"></a>Extraction | A temporary tree holding a Git archive, owned by the caller until close(). |

### F

| Term | Meaning in this implementation |
|---|---|
| <a id="term-file-stamp"></a>File stamp | Modification time plus byte count, used to decide whether a parsed catalogue entry can be reused. |
| <a id="term-finder"></a>Finder | The search dialog that ranks catalogue documents and resolves matches to navigation targets. |
| <a id="term-finger"></a>Finger | The most recently located linked-list Cell and its scalar position. |
| <a id="term-fixture"></a>Fixture | A specified input document or temporary workspace used to reproduce the test. |
| <a id="term-flat-sequence"></a>Flat sequence | One string and one coordinate index for the entire block. |
| <a id="term-flow"></a>Flow | Native editable text. |
| <a id="term-flush"></a>Flush | Write buffered bytes to the required storage boundary. In the local folder save path the temporary file is synchronised before installation, then the directory is synchronised before acknowledgement. |
| <a id="term-foundation"></a>Foundation | Built-in Block vocabulary. |
| <a id="term-fragment"></a>Fragment | A visible line rectangle from a mounted DOM Range, cached relative to its owning frame. |
| <a id="term-layout-frame"></a>Folio layout frame | One placed image, text slice or rule within an imported page layout. |

### G

| Term | Meaning in this implementation |
|---|---|
| <a id="term-gate"></a>Gate | Activation hook that reveals a requested child. |
| <a id="term-gateway"></a>Gateway | Synchronous router for translated input. |
| <a id="term-grammar"></a>Grammar | A bundled set of language-specific lexical rules used to colour source text. |
| <a id="term-grant"></a>Grant | Permitted command action family. |
| <a id="term-guard-collision"></a>Guard collision | Two paths mapping to the same reservation port. |

### H

| Term | Meaning in this implementation |
|---|---|
| <a id="term-half-open-range"></a>Half-open range | Two gap positions bounding content, including the start and excluding the end. |
| <a id="term-headless"></a>Headless | Usable without a browser document or Node-specific global API. |
| <a id="term-headless-editor"></a>Headless editor | A separate runtime handle independent of that occurrence’s lifetime. |
| <a id="term-highlight"></a>Highlight | Named DOM ranges painted without wrapping text. |
| <a id="term-highlight-key"></a>Highlight key | CSS Highlight registry name that connects an annotation type to paint. |
| <a id="term-history-units"></a>History units | UTF-16 code units of inserted and removed text retained across the undo and redo stacks. Replay transfers entries between stacks. Branching, eviction or disposal can reduce the total. |
| <a id="term-hit"></a>Hit | In the text-surface contract, a pointer location resolved to a Block-local scalar gap. Search-result hits belong to the catalogue or lookup that produced them. |
| <a id="term-hybrid"></a>Hybrid | A Solid component surrounding a native editor occurrence. |

### I

| Term | Meaning in this implementation |
|---|---|
| <a id="term-input-frame"></a>Input frame | An entered mode and its cleanup. |
| <a id="term-i2"></a>I2 | Local desktop host. |
| <a id="term-i3"></a>I3 | Topology laboratory. |
| <a id="term-i4"></a>I4 | Scoped interaction laboratory. |
| <a id="term-implicit-treap"></a>Implicit treap | A priority-ordered binary tree whose in-order sequence gives the text order; no absolute position is stored on a node. |
| <a id="term-in-flight-write"></a>In-flight write | Accepted replacement still awaiting completion. |
| <a id="term-inspector"></a>Inspector | List of numeric range captions. |
| <a id="term-installation"></a>Installation | The step that makes prepared state effective. In the local folder adapter a link or rename exposes the new bytes; in a Document writer installation updates the admitted in-memory state. |
| <a id="term-interaction-panel"></a>Interaction panel | Transient command or lookup dialog. |
| <a id="term-interning"></a>Interning | Reusing one handle for the same eligible endpoint key rather than allocating separate handles for every reference. The numeric comparison can instead allocate an endpoint per use. |
| <a id="term-inverse-replay"></a>Inverse replay | Undo a measured change, compare to the original state, then redo and check the edited state. |
| <a id="term-invocation"></a>Invocation | Versioned command request tied to one occurrence. |
| <a id="term-inspector-band-membership"></a>Inspector band membership | Presence of a live mark ID in its band. |
| <a id="term-input-scope"></a>Input scope | An owner and activation context that determines which handlers can receive input. In the modal stack API a null owner selects the global stack. |

### L

| Term | Meaning in this implementation |
|---|---|
| <a id="term-laboratory"></a>Laboratory | Sample wire Document composed of independent providers. |
| <a id="term-lane"></a>Lane | One margin role with independent reading order. |
| <a id="concept-semantic-cohesion"></a>Semantic cohesion | Placement of responsibilities justified by a shared authority, invariant, lifecycle or coordination boundary. A responsibility is an obligation-bearing role independently of its implementation container. |
| <a id="concept-justified-variability"></a>Justified variability | Each supported behavioural mode answers an explicit requirement. A temporary mode has a retirement condition. Provider capability differences do not automatically justify modes within a single provider. |
| <a id="concept-continuous-cabinet-activation"></a>Continuous Cabinet activation | One uninterrupted selection interval of a Cabinet. Observation captures this interval at live delivery. Re-selecting a prepared object after withdrawal starts a different interval. |
| <a id="concept-lifetime-scoped-observation"></a>Lifetime-scoped observation | A provider admits independent registrations for an event during an owning lifetime. Each registration can be revoked independently. Callback entry rechecks eligibility, carries only the declared payload and isolates observer failure. Replay and delivery order are policies of each contract instance. |
| <a id="concept-retirement-disposition"></a>Retirement disposition | The private choice supplied when relinquishing one route acquisition. RetainMembership requests no membership removal. RemoveMembership asks a current claim to invoke the Workspace writer if the record exists. Independent abandonment authority has its own conditions. |
| <a id="term-lease"></a>Lease | A revocable right to use a resource. A resolver lease gives one actor access to a resident Document. A mounted presentation can separately borrow an editor until its occurrence is released. |
| <a id="term-listen-port"></a>Listen port | The local TCP port assigned to the HTTP server. Zero asks the operating system to allocate one. |
| <a id="term-location"></a>Location | Association of a semantic Document owner with a storage filename. |
| <a id="term-logical-forward"></a>Logical forward | Reading-order progression that may point left on screen in right-to-left text. |
| <a id="term-lookup-lifetime"></a>Lookup lifetime | Shared abort signal for request, provider and scope. |
| <a id="term-lost-acknowledgement"></a>Lost acknowledgement | Storage may have replaced bytes even though the Save caller received no confirmation. |

### M

| Term | Meaning in this implementation |
|---|---|
| <a id="term-managed-asset"></a>Managed asset | Bytes retained by the asset store and referenced by cavern identity and content digest. |
| <a id="term-membership-oracle"></a>Membership oracle | Independent sets of mark IDs carried by each scalar. |
| <a id="term-modal-choice"></a>Modal choice | Value of the button that closed the native dialog. |
| <a id="term-modality"></a>Modality | Interaction surface that exposes a command. |
| <a id="term-mount"></a>Mount | One presentation attached to a host surface. |

### N

| Term | Meaning in this implementation |
|---|---|
| <a id="term-native-ink-file"></a>Native .ink file | A serialized Mutable document containing canonical blocks and their placements. |
| <a id="term-native-selection"></a>Native selection | A browser selection retains separate anchor and focus nodes and offsets. Text-node offsets count UTF-16 code units; offsets in an element count child-node boundaries. Chrysalis reads the text-node case for its native editor. |
| <a id="term-native-wire"></a>Native wire | The serialized document envelope loaded or saved by Mutable’s persistence codec. |
| <a id="term-navigation-intent"></a>Navigation intent | Permission for the leaf handling a user gesture to publish navigation updates to its partner. |
| <a id="term-navigation-scope"></a>Navigation scope | The root limiting which Blocks a navigation request can enter. |
| <a id="term-nearest-rank"></a>Nearest rank | For fraction q and n samples, select the sorted measurement at one-based rank ceil(q × n). |
| <a id="term-neighbour"></a>Neighbour | Another document that cites the focus document, or is cited by it. |
| <a id="term-nodenext"></a>NodeNext | Module resolution matching modern Node ESM. |
| <a id="term-noemit"></a>noEmit | Validate types while the runtime/bundler consumes the source. |
| <a id="term-notebook"></a>Notebook | Deliberately delayed fixture provider. |
| <a id="term-numeric-projection"></a>Numeric projection | Resolving all mark handles to explicit start and end gaps. |

### O

| Term | Meaning in this implementation |
|---|---|
| <a id="term-ownership-membership"></a>Owned membership | A parent role places a child at a specific position. Admission checks that the child accepts the matching role end. |
| <a id="term-opaque-widget"></a>Opaque widget | A mounted block whose internal input is handled by its own reader view. |
| <a id="term-order"></a>Order | Sibling position within a subject and role. |
| <a id="term-origin"></a>Origin | Block that initiated the intent. |
| <a id="term-owned-edge"></a>Owned edge | Unique parent relationship for a non-root Block. |
| <a id="term-owned-role"></a>Owned role | Ordered children whose parent is the declaring Block. |
| <a id="term-owner-delivery"></a>Owner delivery | Notification of shared metadata such as committed revision. |
| <a id="term-owner-subscription"></a>Owner subscription | A subscription to the writer’s revision and close events. |

### P

| Term | Meaning in this implementation |
|---|---|
| <a id="term-paced-frame"></a>Paced frame | Elapsed milliseconds from starting an edit until the requested animation-frame callback. This timing includes dispatch and scheduling; the callback alone does not measure visible paint completion. |
| <a id="term-package-export"></a>Package export | An explicitly exposed consumer entry point. |
| <a id="term-package-root"></a>Package root | The directory containing that version’s semantic and foundation entry points. |
| <a id="term-packet"></a>Packet | One translated gesture. |
| <a id="term-page-cache"></a>Page cache | The browser back/forward cache can suspend a page with its live state and later restore it. Its persisted pagehide event lets a host distinguish suspension from an ordinary unload. |
| <a id="term-page-progress"></a>Page progress | The scroll offset as a fraction of the currently displayed page’s scrollable viewport height. |
| <a id="term-panel-frame"></a>Panel frame | Active mode controlling a popup. |
| <a id="term-path"></a>Path | Ordered Blocks from presentation root to destination. |
| <a id="term-pdf-point"></a>PDF point | A page geometry unit equal to one seventy-second of an inch. |
| <a id="term-peer"></a>Peer | A second occurrence of the same semantic document. |
| <a id="term-peer-capability"></a>Peer capability | Requirement on the Block at the opposite endpoint. |
| <a id="term-persisted-pagehide"></a>Persisted pagehide | Page entering browser back/forward cache. |
| <a id="term-piece"></a>Piece | An immutable buffer span identified by its two scalar gaps. |
| <a id="term-pin"></a>Pin | One pending acquisition, live lease or in-flight save keeping a slot alive. |
| <a id="term-pointer-capture"></a>Pointer capture | Browser routing of subsequent events back to the drag handle. |
| <a id="term-port"></a>Port | Capabilities scoped to one mounted Block. |
| <a id="term-preimage"></a>Preimage | Old text or range state needed to reconstruct an edit’s inverse. |
| <a id="term-preparation-lifetime"></a>Preparation lifetime | Optional expiry of a lookup result. |
| <a id="term-presentation-role"></a>Presentation role | Relationship a view follows to mount children. |
| <a id="term-preview"></a>Preview | A temporary effect requested for inspection. In the qualified Research–Edition pairing, Research supplies the request intent and can ask for early withdrawal while its capability is live. The admitting Edition owns the installed temporary ranges and releases them on terminal cleanup. [Qualified pairing](../verification/consolidation-i/semantic-inspection.md#retirement-cleanup-ownership) |
| <a id="term-preview-bounds"></a>Preview bounds | Temporary rectangle in desktop CSS pixels. |
| <a id="term-primitive"></a>Primitive | Concrete writer or storage operation returned by a command provider. |
| <a id="term-profile"></a>Profile | Admitted version of the Mutable JSON file format. |
| <a id="term-promotion"></a>Promotion | Outdent a selected run by one list level. |
| <a id="term-provider"></a>Provider | Named asynchronous source of candidates. |
| <a id="term-presentation-root"></a>Presentation scope | Root of this presentation. |

### Q

| Term | Meaning in this implementation |
|---|---|
| <a id="term-qualified-identity"></a>Qualified Knowledge identity | Durable Cabinet identity, record family and record GUID together. An eligible reader resolves that identity within one exact Cabinet activation. |

### R

| Term | Meaning in this implementation |
|---|---|
| <a id="concept-resource-ownership"></a>Resource ownership | The authority that admits, changes and relinquishes a resource or its binding. An Application may hold an independent lease while the resource authority retains commitment policy. |
| <a id="term-range-endpoints"></a>Range endpoints | Block-local scalar gaps. |
| <a id="term-range-write"></a>Range write | A native Range.setStart or setEnd call recorded by the probe. |
| <a id="term-reactive-root"></a>Reactive root | Solid owner collecting effects and child cleanup. |
| <a id="term-read-back"></a>Read-back | Re-read used to establish which bytes reached storage. |
| <a id="term-reading-order"></a>Reading order | Preorder traversal of the authored hierarchy. |
| <a id="term-reanchoring"></a>Reanchoring | Moving an existing mark endpoint without changing membership. |
| <a id="term-receipt"></a>Receipt | Outcome of an admitted command. |
| <a id="term-ref"></a>Ref | Owner and Block ID together. |
| <a id="term-reference-edge"></a>Reference edge | Link that need not confer ownership. |
| <a id="term-reference-passage"></a>Reference passage | The identified author or publisher text compared with the first-page reconstruction. |
| <a id="term-registry"></a>Registry | Installed provider definitions. |
| <a id="term-relation"></a>Relation | Typed link to another registered command. |
| <a id="term-release-phase"></a>Release phase | Remove departed children before the mount phase adds their new occurrences. |
| <a id="term-remembered-gap"></a>Remembered gap | Block-local scalar position associated with an owner revision. |
| <a id="term-replace"></a>Replace | Install at the bound filename. |
| <a id="term-reservation-port"></a>Reservation port | Per-folder discovery listener on loopback. |
| <a id="term-resident-bytes"></a>Resident bytes | In the Node trial, used heap bytes after constructing a fixture minus the preceding forced-GC reading. This process-wide difference may include changes outside the fixture. |
| <a id="term-resolver"></a>Resolver | Acquires live Document leases by storage key. |
| <a id="term-resource"></a>Resource | Actor’s lease on a resident Document. |
| <a id="term-retention"></a>Retention | The amount a particular owner continues to hold after an operation. Heap comparisons estimate retained JS bytes by subtracting forced-GC samples; changes can be negative and include other live allocations. |
| <a id="term-retirement"></a>Retirement | A property change that removes an annotation from the live document. |
| <a id="term-reviewed-crop"></a>Reviewed crop | The manually identified rectangle enclosing the diagram on page three of the pinned BERT paper. |
| <a id="term-role-list"></a>Role list | Ordered children obtained through a ViewPort. |
| <a id="term-route"></a>Route | The file, optional anchor and optional one-based line interval encoded in the browser hash. |
| <a id="term-runtime"></a>Runtime | Admitted graph and owner writers. |

### S

| Term | Meaning in this implementation |
|---|---|
| <a id="term-scry"></a>Scry | The panel that searches entities and publication text from a captured selection and binds selected mentions. |
| <a id="concept-earned-generality"></a>Earned Generality | Admission of foundational machinery requires a genuine capability gap beyond the existing extension contracts. [Constitutional directive](../constitution/extension-first-directive.md#earned-generality) |
| <a id="term-sdk"></a>SDK | Public contracts shared by the runtime and independent providers. |
| <a id="term-segment"></a>Segment | One identified extent of a Standoff Property in a particular Text Block. It is a range or an intentional point in Block-local scalar gaps. A Property ID identifies the annotation across its segments. |
| <a id="term-sequence"></a>Sequence | A text representation with the same scalar-gap edit and lookup operations as its peers. |
| <a id="term-sequential"></a>Sequential | Vertical movement follows ordered children. |
| <a id="term-session"></a>Session | Running application ID bound to one resource lease. |
| <a id="term-session-token"></a>Session token | Local server credential for this browser desktop. |
| <a id="term-shared-distribution"></a>Shared distribution | Many marks with the same endpoints. |
| <a id="term-shell"></a>Shell | Window and Application graph around Documents. |
| <a id="term-slot"></a>Slot | Residency entry for one storage key. |
| <a id="term-snapshot-counter"></a>Snapshot counter | The number of full document snapshots observed during the typing workload. |
| <a id="term-soft-wrap"></a>Soft wrap | A visual line break with no newline in the stored text. |
| <a id="term-solid-host"></a>Solid host | A second embedding of the same text view. |
| <a id="term-solid-root"></a>Solid root | The component lifetime that owns reactive effects and their disposal. |
| <a id="term-source"></a>Source | Mounted Block or Text occurrence from which input originated. |
| <a id="term-source-pdf"></a>Source PDF | The exact PDF bytes used to recover original pages and placement. The study identifies those bytes by a digest before interpreting coordinates or source-item indexes. |
| <a id="term-source-run"></a>Source run | A standoff Property connecting reconstructed text to one item in the PDF extraction evidence. |
| <a id="term-sparse-handle"></a>Sparse handle | A shared reference to an endpoint, independent of the number of unrelated scalar positions. |
| <a id="term-sparse-model"></a>Sparse model | A map that materialises a Cell only when its position is requested. |
| <a id="term-specification-matrix"></a>Specification matrix | The authoritative Markdown table of architectural structures and their coverage statuses. |
| <a id="term-specifier"></a>Specifier | The path or package name on that edge. |
| <a id="term-split-gap"></a>Split gap | Block-local scalar boundary dividing a list item’s text. |
| <a id="term-spread"></a>Spread | A presentation block arranging two reader leaves and their navigation bindings. |
| <a id="term-stage"></a>Stage | The overlay container whose origin defines thread path coordinates in CSS pixels. |
| <a id="term-stage-hook"></a>Stage hook | Optional observer used for controlled failure injection. |
| <a id="term-stop"></a>Stop | Refuse to cross the current navigation boundary. |
| <a id="term-structure-tree"></a>Structure tree | The PDF’s tagged logical hierarchy, distinct from the parser’s geometrically inferred text groups. |
| <a id="term-subject-object"></a>Subject/object | Declaring and receiving endpoints of a role. |
| <a id="term-subtree-maximum"></a>Subtree maximum | Largest endpoint in an interval subtree, used to prune intersection queries. |
| <a id="term-survivor"></a>Survivor | A pre-existing Cell outside the replaced interval whose object identity must remain stable. |

### T

| Term | Meaning in this implementation |
|---|---|
| <a id="term-textsurface"></a>TextSurface | Occurrence-local access to native selection, focus and temporary highlights. |
| <a id="term-thread"></a>Thread | A transient SVG connector between mounted endpoints of a logical relationship. |
| <a id="term-token"></a>Token | An opaque storage identity used by conditional file replacement. A null expected token requests a new file. The folder adapter derives its token from file bytes; a writer’s content token independently tracks edit history and dirty state. |
| <a id="term-tool-scope"></a>Tool scope | Temporary input routing for a palette, search or menu. |
| <a id="term-topology"></a>Topology | Composite Block and navigation providers. |
| <a id="term-trial-entry"></a>Trial entry | A separately loadable browser example for one of the historical or Chrysalis editor models. |
| <a id="term-trial-graph"></a>Trial graph | In-memory Workspace and Document joined through the Application. |
| <a id="term-trial-workspace-mount"></a>Trial workspace mount | Mount point for the in-memory trial graph. |

### U

| Term | Meaning in this implementation |
|---|---|
| <a id="term-uncertain-write"></a>Uncertain write | Replacement may have succeeded without an acknowledgement. |
| <a id="term-unmount"></a>Unmount | Dispose one occurrence and revoke the handles and subscriptions it owns. |

### V

| Term | Meaning in this implementation |
|---|---|
| <a id="term-view-registry"></a>View registry | Host mapping from Block types to presenters. |
| <a id="term-view-port"></a>ViewPort | Capabilities scoped to one mounted Block. |
| <a id="term-visible-end"></a>Visible end | Greatest scalar end among captions on the selected page. |
| <a id="term-visit"></a>Visit | A counter-specific observation of a record during an operation. In the semantic benchmark segmentVisits counts inspected Property segments; tree-node visits and directory comparisons have separate meanings. |

### W

| Term | Meaning in this implementation |
|---|---|
| <a id="term-window-record"></a>Window record | Persisted Workspace placement and application route. |
| <a id="term-window-view"></a>Window view | Mounted pane, presentation signals and optional resource lease. |
| <a id="term-wire-order"></a>Wire order | The persisted order of relationship records. |
| <a id="term-wire-record"></a>Wire record | Object in a persisted Mutable file. |
| <a id="term-workspace-layout"></a>Workspace layout | Persisted arrangement of Windows and Application references. |
| <a id="term-writer"></a>Writer | The folder-backed process serving the local desktop. |

### X

| Term | Meaning in this implementation |
|---|---|
| <a id="term-x"></a>X | A specification-maturity label requiring experimental validation. |

### Local participation

- <a id="concept-local-actor"></a>**Local Actor.** Enduring identity explicitly declared in local settings. A Cabinet may record that identity as the origin of a mutation.
- <a id="concept-user-profile"></a>**User Profile.** Named personal preferences associated with a local Actor. The JSON format also uses Profile for a version of its persistent schema.
- <a id="concept-participation-session"></a>**Participation Session.** Revocable interval associated with the current Profile. Each fresh selection begins a separate interval.
- <a id="term-architectural-scenario"></a>**Architectural scenario.** Identified conditions, trigger and expected behaviour exercising a scoped assertion. A witness records one execution of the scenario.
