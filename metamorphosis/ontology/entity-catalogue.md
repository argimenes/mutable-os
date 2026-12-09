# Architectural entity passports

Start at [OS](#os) and descend through named constituents. Parent links describe magnification in this edition. A related link crosses to a collaborator or dependency. Depth is relative to this reading path. Detailed operations can have a further L5–L6 view. The adjacent contracts distinguish approved constraints, endorsed directions and open policies. Each passport connects the entity to evidence, diagrams, behaviour, intent, decisions, verification and the remaining question. The linked ADR supplies the approved constraints in its stated scope. [Atlas by dimension and perspective](../atlas/INDEX.md) · [Detailed ontology and counterexamples](resource-model.md)

<a id="os"></a>
### OS · Mutable operating environment

L0 · Root · Constituents [SHELL](#shell), [RESOURCE](#resource), [SEM](#sem), [MAT](#mat), [STORE](#store), [EXT](#ext).

Hosts workspaces and composes application access. Author intent → workspace/application context. Keeps workspace lifecycle with SHELL. **Witness.** Launch into a fresh workspace, tear down pending restores. App presence must not imply resource ownership.

structural / interactional · [Map](../atlas/INDEX.md#hierarchy) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q2) · [A01](../archaeology/reference-anchors/INDEX.md#a01)

<a id="shell"></a>
### SHELL · Desktop shell

Phase IV · [formal runtime definition](runtime-passports.md#shell).

L1 · Parent [OS](#os) · Constituents [APP](#app), [WIN](#win), [INPUT](#input).

Launch, switch and arrange applications. Launch or restore descriptor → eligible APP/WIN. Owns presentation choice and work area. **Witness.** Modal block, missing registration, cancelled restore. Verify callback, command and placeholder paths.

structural / interactional · [Map](../atlas/macroarchitecture/desktop.md) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q2) · [A01](../archaeology/reference-anchors/INDEX.md#a01)

<a id="app"></a>
### APP · Application

Phase IV · [formal runtime definition](runtime-passports.md#app).

L2 · Parent [SHELL](#shell) · Constituents [HOST](#host) · Related [DOC](#doc), [CAP](#cap).

Supplies activity, commands and supported presentations. Launch intent or object → instance and available hosts. Owns its local authoring and interaction policy. **Witness.** Exercise absent/unsupported view and two instances. Must not require another application's mounted UI.

structural / interactional · [Map](../atlas/macroarchitecture/desktop.md) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q2) · [A05](../archaeology/reference-anchors/INDEX.md#a05)

<a id="host"></a>
### HOST · Application host slot

Phase IV · [formal runtime definition](runtime-passports.md#host).

L3 · Parent [APP](#app) · Related [OCC](#occ), [CAP](#cap).

Connects a retained session or projection to an app surface. Acquire/transfer/release → current slot and generation. Holds its presentation lease. **Witness.** Invalidate pending transfer on replacement, recover origin. Host disposal cannot silently delete DOC.

structural / interactional · [Map](../atlas/macroarchitecture/desktop.md) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q2) · [A05](../archaeology/reference-anchors/INDEX.md#a05)

<a id="win"></a>
### WIN · Window

Phase IV · [formal runtime definition](runtime-passports.md#win).

L2 · Parent [SHELL](#shell).

Ranks and scopes a hosted presentation. Activate, minimise, restore, close → activity/guard outcomes. Owns window identity, layer and surface lifetime. **Witness.** Reject stale generation and cancelled close. Check independent visible/mounted/focused flags.

structural / interactional · [Map](../atlas/macroarchitecture/desktop.md) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q2) · [A02](../archaeology/reference-anchors/INDEX.md#a02)

<a id="input"></a>
### INPUT · Input routing

Phase IV · [formal runtime definition](runtime-passports.md#inputctx).

L2 · Parent [SHELL](#shell) · Constituents [SEL](#sel).

Determines which engaged owner may consume or delegate an event. Native event, path, modal state, mount and mode → scoped action or browser handling. Owns transient routing state. **Witness.** Invalidate stale mount and chord. One gesture invokes at most one accepted action.

interactional / behavioural · [Map](../atlas/macroarchitecture/input.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-b) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q3) · [A09](../archaeology/reference-anchors/INDEX.md#a09)

<a id="sel"></a>
### SEL · Selection and caret

Phase IV · [source selection and focus handoff](../atlas/interaction-workflows.md#scry).

L3 · Parent [INPUT](#input) · Related [OCC](#occ), [RANGE](#range).

Owns an occurrence's anchor, head and active editing context. Native or logical selection → ordered edit bounds on demand. Direction survives for display and extension. **Witness.** Test native control ownership, multiple selections and remount. A peer's caret cannot claim focus.

interactional / behavioural · [Map](../atlas/macroarchitecture/input.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-b) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q3) · [A11](../archaeology/reference-anchors/INDEX.md#a11)

<a id="resource"></a>
### RESOURCE · Resource

L1 · Parent [OS](#os) · Constituents [DOC](#doc) · Related [STORE](#store).

Names an independently identifiable object across presentations. A scoped identity resolves to an owner, state and binding, or a stated unavailable result. **Witness.** Verify rename/reopen, ambiguity, moved targets and copies.

informational / temporal · [Map](resource-model.md#containment) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q1) · [A37](../archaeology/reference-anchors/INDEX.md#a37)

<a id="doc"></a>
### DOC · Document

L2 · Parent [RESOURCE](#resource) · Constituents [BLOCK](#block), [PLACE](#place), [VIEW](#view), [TX](#tx) · Related [HOST](#host), [STORE](#store).

Owns authored composition independently of the hosting application. Open, edit, save → current version, dirty state and bound resource. Delegates persistence to STORE. **Witness.** Two hosts see one change. Test manual reopen, stale save, close with unsaved text.

informational / temporal · [Map](resource-model.md#containment) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q1) · [A24](../archaeology/reference-anchors/INDEX.md#a24)

**Chrysalis implementation witness for DOC.** Root admission creates the owner authority, including a Document whose registered children offer no text capability. It survives withdrawal of its first text editor and can still checkpoint and replay structural history. [Owner contract](../verification/foundational-design-consolidation/architecture.md)

<a id="block"></a>
### BLOCK · Block

L3 · Parent [DOC](#doc) · Constituents [TEXT](#text), [SYNC](#sync) · Related [CAP](#cap), [TX](#tx).

Encapsulates its content, intrinsic behaviour and presentation machinery. Admitted edit → versioned content. May own definitions or be referenced through PLACE. **Witness.** Preserve opaque authored fields. Unmount releases the occurrence, not the referenced content.

structural / extensibility · [Map](../specifications/block-sovereignty.md#observed) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-003](../constitution/design-intents.md#dir-003) · [Related ADR](../decisions/register.md#adr-003) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q10) · [A06](../archaeology/reference-anchors/INDEX.md#a06)

<a id="text"></a>
### TEXT · Logical text and edit operations

L4 · Parent [BLOCK](#block) · Constituents [STREAM](#stream), [MATERIAL](#material), [PROP](#prop), [MUT](#mut).

Phase V · [EI01–06 and coordinate conversion](../specifications/core-editor.md) · [ED01–19](../specifications/core-editor-operations.md).

Preserves ordered inline units across editing and capture. Validated splice → ordered text and position map. Storage can be compact or expanded. **Witness.** Count units explicitly at every boundary. Round-trip embedded objects, combined characters and empty blocks.

informational / presentational · [Map](../specifications/text-materialisation.md#resident) · [Contract / lifecycle](../specifications/text-materialisation.md#release) · [DIR-007](../constitution/design-intents.md#dir-007) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q13) · [A16](../archaeology/reference-anchors/INDEX.md#a16)

<a id="stream"></a>
### STREAM · Text stream

L5 · Parent [TEXT](#text).

Defines ordered logical text independently of its working representation. An ordered sequence at a given Block state admits slicing or splicing in declared units. **Witness.** Recover identical authored text after local materialisations are discarded.

informational / presentational · [Map](../specifications/text-materialisation.md#resident) · [Contract / lifecycle](../specifications/text-materialisation.md#release) · [DIR-007](../constitution/design-intents.md#dir-007) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q13) · [A16](../archaeology/reference-anchors/INDEX.md#a16)

<a id="material"></a>
### MATERIAL · Text materialisation

Phase IV · [materialisation and release relationship](runtime-relationships.md#rx11).

L5 · Parent [TEXT](#text) · Constituents [CELL](#cell) · Related [OCC](#occ), [SYNC](#sync).

Realises a stream at a specific lifetime and state. Admission binds to a current Block revision. Local representation may contain character handles. **Witness.** Evict with annotations and history intact. A detached materialisation requires a justified holder.

informational / presentational · [Map](../specifications/text-materialisation.md#resident) · [Contract / lifecycle](../specifications/text-materialisation.md#release) · [DIR-007](../constitution/design-intents.md#dir-007) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q13) · [A38](../archaeology/reference-anchors/INDEX.md#a38)

<a id="cell"></a>
### CELL · Editing Cell

Phase IV · [materialisation and release relationship](runtime-relationships.md#rx11).

L6 · Parent [MATERIAL](#material) · Related [RANGE](#range), [SPAN](#span).

Phase V · [Cell ownership, cardinality and lifetime](../specifications/core-editor.md) · [Inserted Cell and SPAN](../atlas/microarchitecture/core-mutation-traces.md#et01).

Represents one character instance and supports resident standoff endpoints. Transient runtime identity within a materialisation. Current compact Cells carry logical index and UTF-16 offset. **Witness.** Rebind after release, preserve annotation meaning, and verify local cost. The file requires no Cell IDs.

informational / presentational · [Map](../specifications/text-materialisation.md#resident) · [Contract / lifecycle](../specifications/text-materialisation.md#release) · [DIR-007](../constitution/design-intents.md#dir-007) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q13) · [A17](../archaeology/reference-anchors/INDEX.md#a17)

<a id="prop"></a>
### PROP · Standoff property

L5 · Parent [TEXT](#text) · Constituents [RANGE](#range) · Operations [bind, transform and retire](../atlas/microarchitecture/operations.md#prop-ops).

Phase V · [Typed endpoint, affinity and validity policies](../specifications/core-editor.md) · [Overlapping and nested example](../atlas/microarchitecture/core-mutation-traces.md#et04).

In the Phase V resident-containment proposal, the Text Block owns the collection, each nonempty Property segment references its boundary Cells, and each Cell lists the Properties starting or ending there. [Lookup and index maintenance](../specifications/core-editor.md#containment)

**I5-A · AS-IS.** A Block-owned header can identify several extents of its Block. A Document-owned header can identify extents in multiple Blocks of that Document. Each target maintains its own indexed anchor handles. The Document writer installs both kinds under one revision. A saved fragment exposes the same semantic fields with persistent string IDs. [Semantic authority and retrieval](../verification/i5/construction.md)

Associates typed meaning or behaviour with an extent or point. Create/transform/retire → authored type, metadata, target and endpoints. A renderer consumes a projection. **Witness.** Crossing ranges, duplicate legacy IDs and linked definitions must retain distinctions after Undo.

behavioural / temporal · [Map](../atlas/microarchitecture/mutation.md) · [Contract / lifecycle](../specifications/text-materialisation.md#endpoints) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q5) · [A18](../archaeology/reference-anchors/INDEX.md#a18)

<a id="range"></a>
### RANGE · Range and anchor mapping

L6 · Parent [PROP](#prop) · Operations [point affinity](../atlas/microarchitecture/operations.md#affinity) · Related [CELL](#cell), [REV](#rev).

Translates an interval or point through a mutation. Typed coordinates, affinity and edit → new endpoints or consumption. Resolves type-specific durable exceptions. **Witness.** Check boundary equality, empty text, whole consumption and Ghost points. No DOM dependency.

behavioural / temporal · [Map](../atlas/microarchitecture/mutation.md) · [Contract / lifecycle](../specifications/text-materialisation.md#endpoints) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q5) · [A18](../archaeology/reference-anchors/INDEX.md#a18)

<a id="mut"></a>
### MUT · Mutation processing

L5 · Parent [TEXT](#text) · Operations [insert](../atlas/microarchitecture/operations.md#insert) · [delete](../atlas/microarchitecture/operations.md#delete) · [replace](../atlas/microarchitecture/operations.md#replace) · [split](../atlas/microarchitecture/operations.md#split) · [join](../atlas/microarchitecture/operations.md#merge) · Related [TX](#tx), [SEL](#sel).

Applies authored intentions to valid targets and transforms dependants. Replacement, insertion, deletion and structural joins cross a canonical transaction boundary. **Witness.** Check partial and total consumption, rollback, Undo and peer coherence.

behavioural / temporal · [Map](../atlas/microarchitecture/mutation.md) · [Contract / lifecycle](../specifications/text-materialisation.md#endpoints) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q5) · [A18](../archaeology/reference-anchors/INDEX.md#a18)

<a id="sync"></a>
### SYNC · Block-level logical synchronisation

L4 · Parent [BLOCK](#block) · Constituents [REV](#rev) · Related [TX](#tx), [OCC](#occ).

Allows independent occurrences to agree on accepted content. One logical mutation may affect text, annotations, Block properties, structure or availability. **Witness.** Trace duplicates, missed updates, read-only deferral, stale writes and Undo without feedback loops.

operational / interactional · [Map](../specifications/block-synchronisation.md#change) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-b) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q12) · [A42](../archaeology/reference-anchors/INDEX.md#a42) · [A43](../archaeology/reference-anchors/INDEX.md#a43)

<a id="rev"></a>
### REV · Revision

L5 · Parent [SYNC](#sync).

Distinguishes states of a resource for validation, historical reading and recovery. A revision witness is compared in the scope of its source. Local layout generations describe another fact. **Witness.** Check source, lineage, gap, same filename with different identity and pinned historical version.

operational / interactional · [Map](../specifications/block-synchronisation.md#change) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-b) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q12) · [A38](../archaeology/reference-anchors/INDEX.md#a38)

<a id="place"></a>
### PLACE · Placement

L3 · Parent [DOC](#doc) · Related [BLOCK](#block), [OCC](#occ).

Attaches content in an owned, reference or inline slot. Insert/move/remove → validated topology. An authored placement can carry its own ID. **Witness.** Detect ownership cycles, distinguish private document registration, verify reference removal and Undo.

informational / temporal · [Map](resource-model.md#containment) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q1) · [A06](../archaeology/reference-anchors/INDEX.md#a06)

<a id="view"></a>
### VIEW · Projection / view

L3 · Parent [DOC](#doc) · Constituents [OCC](#occ), [SPAN](#span), [GEOM](#geom) · Related [HOST](#host).

Resolves a rooted view into finite addressable occurrences. Content and placement path resolve a view-local node. Mounting creates its presentation. Owns occurrence addresses. **Witness.** Two references to one Block must resolve distinctly. Dispose subscriptions and handle recursion.

presentational / temporal · [Map](resource-model.md#representations) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-d) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q14) · [A08](../archaeology/reference-anchors/INDEX.md#a08)

<a id="occ"></a>
### OCC · Occurrence

Phase IV · [formal runtime definition](runtime-passports.md#occ).

L4 · Parent [VIEW](#view) · Related [PLACE](#place), [HOST](#host).

Distinguishes one manifestation of a target in a context. A route and current view identify which local interaction, address and geometry apply. **Witness.** Compare two occurrences of one Block at different widths. Release local state on disposal.

presentational / temporal · [Map](resource-model.md#representations) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-d) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q14) · [A40](../archaeology/reference-anchors/INDEX.md#a40)

<a id="span"></a>
### SPAN · Character DOM presentation

L4 · Parent [VIEW](#view) · Related [CELL](#cell), [OCC](#occ).

Presents addressable characters in an interactive occurrence. Presentation key plus value → retained or updated node. Release on unmount. **Witness.** Preserve native text node when compatible. Check IME, caret and removal of indexes.

informational / presentational · [Map](../specifications/text-materialisation.md#resident) · [Contract / lifecycle](../specifications/text-materialisation.md#release) · [DIR-007](../constitution/design-intents.md#dir-007) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q13) · [A20](../archaeology/reference-anchors/INDEX.md#a20)

<a id="geom"></a>
### GEOM · Occurrence geometry

L4 · Parent [VIEW](#view) · Operations [measure](../atlas/microarchitecture/operations.md#measure) · [cache](../atlas/microarchitecture/operations.md#cache) · [invalidate](../atlas/microarchitecture/operations.md#invalidate) · Related [OCC](#occ), [SPAN](#span).

Supplies valid local character or range fragments. Occurrence, range, layout version → visual boxes or unavailable result. Owns derived measurements only. **Witness.** Invalidate for reflow, fonts and transforms. Count local reads and compare unchanged output.

operational / performance · [Map](../atlas/microarchitecture/rendering.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-d) · [DIR-005](../constitution/design-intents.md#dir-005) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#text) · [Question](../progress/open-questions.md#q6) · [A21](../archaeology/reference-anchors/INDEX.md#a21)

<a id="tx"></a>
### TX · Canonical transaction

L3 · Parent [DOC](#doc) · Related [REV](#rev), [BLOCK](#block).

Atomically admits authoring changes. Intent and current preimage → records, change notification and history. No authority over focus or pixel geometry. **Witness.** Abort stale or invalid writes before publication. Compare rollback and bounds against a broad oracle.

operational / interactional · [Map](../specifications/block-synchronisation.md#change) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-b) · [DIR-004](../constitution/design-intents.md#dir-004) · [Related ADR](../decisions/register.md#adr-001) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q12) · [A07](../archaeology/reference-anchors/INDEX.md#a07)

<a id="sem"></a>
### SEM · Knowledge domain

Phase III drill-down · [workspace graph and research workflows](../atlas/knowledge/INDEX.md).

L1 · Parent [OS](#os) · Constituents [ENTITY](#entity), [CLAIM](#claim), [MENTION](#mention), [REL](#rel) · Related [DOC](#doc).

Resolves scoped authored knowledge and derived passage evidence. Scoped queries/commands → records or evidence with freshness. Vault authority is explicit. **Witness.** A stale saved mention cannot override live evidence. Keep unknown coverage visible.

informational / temporal · [Map](../atlas/macroarchitecture/objects.md) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q7) · [A25](../archaeology/reference-anchors/INDEX.md#a25)

<a id="entity"></a>
### ENTITY · Entity

Phase III drill-down · [classification, identity and retirement](semantic-knowledge.md#classification).

L2 · Parent [SEM](#sem).

Identifies a referent across names and mentions. Scoped identity → canonical record. Renaming the Entity and changing passage wording have separate owners. **Witness.** Check homonyms, unresolved references, alias and stale revision. Keep UI choice independent of GUID.

informational / temporal · [Map](../atlas/macroarchitecture/objects.md) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q7) · [A26](../archaeology/reference-anchors/INDEX.md#a26)

<a id="claim"></a>
### CLAIM · Claim

Phase III drill-down · [participants, qualifiers, evidence and statement lifecycle](semantic-knowledge.md#statement).

L2 · Parent [SEM](#sem) · Related [ENTITY](#entity).

Expresses an authored assertion with participants, qualifiers and optional evidence. Claim command plus expected revisions → assertion and associated roles. Source evidence can cite a Document. **Witness.** Verify parent conflict and unchanged source Documents when graph roles change.

informational / temporal · [Map](../atlas/macroarchitecture/objects.md) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q7) · [A26](../archaeology/reference-anchors/INDEX.md#a26)

<a id="mention"></a>
### MENTION · Mention

Phase III drill-down · [authored occurrence and projected locations](semantic-knowledge.md#occurrence).

L2 · Parent [SEM](#sem).

Records evidence of an authored reference at one or more source ranges. Derived facts carry resource context and can be recomputed. An Entity has independent identity. **Witness.** A shifted reference can preserve meaning. Verify wording, offsets and freshness separately.

informational / temporal · [Map](../atlas/macroarchitecture/objects.md) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q7) · [A25](../archaeology/reference-anchors/INDEX.md#a25)

<a id="rel"></a>
### REL · Relationship

Phase III drill-down · [directed edge and historical MetaRelation](semantic-knowledge.md#relationship).

L2 · Parent [SEM](#sem).

Represents an explicitly authored semantic connection. The semantic authority owns identity and scope. A graph rendering derives a view of it. **Witness.** Verify source/target direction and distinguish spatial Tethers or inferred co-occurrence.

informational / temporal · [Map](../atlas/macroarchitecture/objects.md) · [Contract / lifecycle](identity-lifecycle.md) · [DIR-001](../constitution/design-intents.md#dir-001) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q7) · [Canonical knowledge](../../docs/architecture/PERSISTENCE_AND_HISTORY.md)

<a id="mat"></a>
### MAT · Material composition

L1 · Parent [OS](#os) · Constituents [PORTAL](#portal), [WAYPOINT](#waypoint), [TRAIL](#trail), [DOSSIER](#dossier) · Related [PLACE](#place), [VIEW](#view).

Composes exposure, ordered membership and placements. Arrangement gesture → preview, then authored composition when committed. Resolved sources retain separate owners. **Witness.** Remove a member and retain its Document. Exercise missing targets, history and cancellation.

structural / temporal · [Map](../specifications/material-grammar.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-e) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q9) · [A28](../archaeology/reference-anchors/INDEX.md#a28)

<a id="portal"></a>
### PORTAL · Portal

L2 · Parent [MAT](#mat) · Related [BLOCK](#block), [PLACE](#place).

Resolves material through an independently identifiable target descriptor. Definition and panel placement are authored separately from source and local mount. **Witness.** Delete the target, then restore a verified match. A snapshot remains pinned.

structural / temporal · [Map](../specifications/material-grammar.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-e) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q9) · [A51](../archaeology/reference-anchors/INDEX.md#a51)

<a id="waypoint"></a>
### WAYPOINT · Waypoint

L2 · Parent [MAT](#mat).

Names a logical target for later navigation. A durable record can refer to a passage without holding its DOM or one visible occurrence. **Witness.** Retire the Waypoint and keep the Trail stop intelligible.

structural / temporal · [Map](../specifications/material-grammar.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-e) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q9) · [Research records](../../src/features/scrollspace/research/model.ts)

<a id="trail"></a>
### TRAIL · Trail

L2 · Parent [MAT](#mat) · Related [WAYPOINT](#waypoint).

Orders identified stops that refer to Waypoints. The Trail owns its ordered stops and transition jottings. **Witness.** Reordering must preserve the meaning of a repeated visit and a still-resolvable target.

structural / temporal · [Map](../specifications/material-grammar.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-e) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q9) · [Research records](../../src/features/scrollspace/research/model.ts)

<a id="dossier"></a>
### DOSSIER · Dossier

L2 · Parent [MAT](#mat).

**TO-BE.** An independently identifiable, authorable research environment owns its composition, navigation and curated associations. A referenced Document, query or semantic assertion keeps its authority. The inspected CARDex association remains unavailable. **Witness.** Remove one of two routes to a letter, share a captured revision and reopen it in another host. [Formal Dossier passport and cardinalities](../specifications/dossier.md) · [DV01–02](../verification/dossier-scenarios.md#dv01)

structural / temporal · [Map](../specifications/material-grammar.md) · [Contract / lifecycle](../specifications/block-synchronisation.md#scenario-e) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#other) · [Question](../progress/open-questions.md#q9) · [Application inventory](../archaeology/feature-inventory.md)

<a id="store"></a>
### STORE · Persistence and interchange

L1 · Parent [OS](#os) · Related [REV](#rev).

Verifies resource identity, binding and durable representations. Explicit Open/Save or transfer → validated resource or actionable failure. Owns I/O and format boundaries. **Witness.** Keep format conversion explicit. Test unknowns, stale destination, duplicate identities and interrupted writes.

informational / operational · [Map](identity-lifecycle.md#identity-map) · [Contract / lifecycle](../specifications/shared-infrastructure.md) · [DIR-002](../constitution/design-intents.md#dir-002) · [Related ADR](../decisions/register.md#adr-002) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q8) · [A24](../archaeology/reference-anchors/INDEX.md#a24)

<a id="ext"></a>
### EXT · Extension contributions

**First-party construction test.** Distinguish executable registration, the capability it supplies, and an authored resource which uses that capability. A supported family can retain its native representation while its optional interpreter is absent. A DCP participant can author a new instance or composite within a grant. Receiving such material cannot install code. [Extension audit](../atlas/extension-first-audit.md#ef04) · [DCP boundary](../atlas/extension-first-audit.md#ef14)

L1 · Parent [OS](#os) · Constituents [CAP](#cap) · Related [APP](#app).

Admits scoped feature, command, renderer and presentation contributions. Register capability → owned contribution and release path. Host supplies narrow access. **Witness.** Test disposal, conflicts and disabled or unknown modes. Dependencies need a named caller.

structural / extensibility · [Map](../specifications/block-sovereignty.md#observed) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-003](../constitution/design-intents.md#dir-003) · [Related ADR](../decisions/register.md#adr-003) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q10) · [A36](../archaeology/reference-anchors/INDEX.md#a36)

<a id="cap"></a>
### CAP · Capability

Phase IV · [formal runtime definition](runtime-passports.md#cap).

L2 · Parent [EXT](#ext).

Describes an available facility or permitted operation in context. A host or Block can accept, decline or report an unavailable presentation or action. **Witness.** Remove a Leaf adapter without losing the underlying Spread. Check edit permission independently.

structural / extensibility · [Map](../specifications/block-sovereignty.md#observed) · [Contract / lifecycle](../specifications/block-sovereignty.md#host-contract) · [DIR-003](../constitution/design-intents.md#dir-003) · [Related ADR](../decisions/register.md#adr-003) · [Maturity and verification](../progress/entity-coverage.md#document) · [Question](../progress/open-questions.md#q10) · [A54](../archaeology/reference-anchors/INDEX.md#a54)

<a id="contribution"></a>
### CONTRIBUTION · Dialectic contribution

L3 · Parent [BLOCK](#block) · Related [DOC](#doc), [SEM](#sem), [OCC](#occ).

An attributable contribution in a conversation Document has its own native container identity and may contain an ordered composition. Replies and citations identify contributions, passages or other resources independently of their position on screen. Two occurrences of one contribution can use different arrangements. A proposal carried by the contribution needs admission by the owner of the proposed effect. [Source witness](../archaeology/witnesses.md#w44) · [Contract](../specifications/dialectic-collaboration.md) · [Maturity](../progress/entity-coverage.md#collaboration) · [Q40](../progress/open-questions.md#q40)

<a id="correspondence"></a>
### CORRESPONDENCE · Source-to-text correspondence

L3 · Parent [RESOURCE](#resource) · Related [DOC](#doc), [BLOCK](#block), [SEM](#sem).

TO-BE. An identifiable, revisioned scholarly alignment groups one or more versioned source selectors with one or more versioned counterpart passages. Its owner records relation kind, grouping, method and review. Survival can be tested by closing Folio and following the same alignment from a Claim in Dossier. Physical storage ownership and portable interchange remain open. [Contract and multiplicity](../specifications/folio-source-correspondence.md#contract) · [Maturity](../progress/entity-coverage.md#folio) · [Q43](../progress/open-questions.md#q43)

## Glossary

- [Waypoint / Trail](glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Entity / Mention](glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Passport](glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Witness](glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Portal](glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Character / Cell / SPAN](glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [IME composition](glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
