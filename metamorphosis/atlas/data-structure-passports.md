---
id: FOUNDATIONAL-DATA-STRUCTURE-PASSPORTS
model: TO-BE
status: proposed-for-review
source_revision: 66dd7cbcec6fe655ee6d3446b3d37c012428c98f
structures:
  - id: DS01
    aliases: [DS-CELL-SEQUENCE]
    name: Resident Cell Sequence
    title: Resident Cell Sequence
    entities: [CELL, PROP]
    nexus: [NP01]
    scope: Phase V baseline
    design_status: provisional
    empirical_status: verification-required
    purpose: Efficient local text editing and traversal within a materialised Block.
    representation:
      candidate: Doubly linked Cells
    nexus_points:
      - Traverse to the next or previous Cell from a known Cell.
      - Insert a scalar at a resolved gap.
      - Delete a scalar at a resolved Cell.
      - Resolve a resident Property endpoint.
      - Read a known Cell's logical index or locate a Cell by index.
    invariants:
      - Neighbour references are reciprocal and traversal yields logical order.
      - Each live Cell belongs to one materialisation.
      - Cached indexes and encoding offsets match the published sequence.
      - Property endpoint references agree with the inverse entries on boundary Cells.
    maintenance:
      insertion: [Link the inserted batch and adjacent survivors, maintain affected boundaries, update displaced suffix positions before publication.]
      deletion: [Identify affected endpoint owners before retirement, reconnect survivors, apply boundary policies and update displaced suffix positions.]
      release: [Detach resident endpoint and mount bindings, release Cells and cached positions.]
    strategic_caches:
      - Character index and intrinsic encoding width on each Cell.
      - Encoding start offsets for the coordinates consumers use.
      - Geometry and DOM addresses scoped to the mounted occurrence.
    computation_eliminated:
      - Neighbour discovery from a known Cell.
      - Repeated prefix counting to determine a known Cell's current position.
      - DOM searches when a valid occurrence-local address is available.
      - Repeated searches for Properties starting or ending at a known Cell.
    alternatives: [Array, Chunked sequence, Rope, Piece table]
    decision_basis: [Human legibility, Historical Speedy experience, Representative Block workloads, Comparative performance evidence]
  - {id: DS02, title: "Occurrence-local geometry", entities: [OCC,GEOM], nexus: [NP02], scope: "Phase V proposal", design_status: provisional, empirical_status: verification-required}
  - {id: DS03, title: "Authoritative resident Block state", entities: [BLOCK,TEXT], nexus: [NP01,NP03], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS04, title: "Accepted mutation description", entities: [TX,BLOCK], nexus: [NP03,NP05], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS05, title: "Occurrence registry", entities: [OCC,BLOCK], nexus: [NP03,NP05], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS06, title: "Scoped subscriber collections", entities: [SYNC,OCC], nexus: [NP03], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS07, title: "History and inverse operations", entities: [TX,REV], nexus: [NP04], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS08, title: "Document dirty state", entities: [DOC,STORE], nexus: [NP06], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS09, title: "Resource revisions", entities: [REV,BLOCK,DOC], nexus: [NP01,NP03,NP04,NP05,NP06], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS10, title: "Occurrence reconciliation state", entities: [OCC,SEL,SYNC], nexus: [NP05], scope: "Phase VI candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS11, title: Occurrence interaction state, entities: [INPUTCTX,OCC,SEL], nexus: [NP07,NP08], scope: "Desktop interaction proposal", design_status: provisional, empirical_status: verification-required}
  - {id: DS12, title: Revision-qualified passage evidence, entities: [REF,BLOCK,REV], nexus: [NP09], scope: "Retrieval and disclosure candidate", design_status: provisional, empirical_status: verification-required}
  - {id: DS13, title: Relational role declarations, entities: [BLOCK,PLACE,REF], nexus: [NP11], scope: "Extension and structural editing", design_status: provisional, empirical_status: verification-required}
---
# Foundational Data Structure Passports

Start with an operation that many callers depend on. An **Entity Passport** identifies what must retain its meaning across changes. A **Nexus Point Passport** identifies the operation, its caller and the result it must be able to trust. A **Data Structure Passport** records what information to arrange in advance, who keeps it coherent and what work that saves the caller. These relationships are many-to-many. The IDs below name architectural records in the Atlas. [Human directive](../constitution/foundational-data-structure-design.md) · [Entity Passports](../ontology/entity-catalogue.md) · [Consolidated review](../verification/foundational-data-structure-review.md)

## Nexus Point Passports

| Operation | Caller, required result and trust boundary | Candidate structures and operation contract |
|---|---|---|
| <a id="np01"></a>NP01 · Edit and resolve an annotated passage | A Block admits a typed splice. Its reader needs valid endpoint indexes at the new revision. | [DS01](#ds01) · [DS03](#ds03) · [DS09](#ds09) · [ED07](../specifications/core-editor-operations.md#ed07) |
| <a id="np02"></a>NP02 · Resolve the displayed shape of a range | An occurrence needs current local fragments for an underline, preview or hit test after reflow. | [DS02](#ds02) · [Coordinated measurement](../specifications/core-editor-occurrences.md#frame-pass) |
| <a id="np03"></a>NP03 · Publish one accepted change | The authority knows what changed and must reach interested consumers once at the accepted revision. | [DS03](#ds03) · [DS04](#ds04) · [DS05](#ds05) · [DS06](#ds06) · [DS09](#ds09) · [Publication boundary](../specifications/block-synchronisation.md#presentation-timing) |
| <a id="np04"></a>NP04 · Undo an accepted edit | The history owner needs the affected preimage and expected state to restore text, structure and Property identity after the originating mount closes. | [DS07](#ds07) · [DS09](#ds09) · [Restore contract](../specifications/core-editor-operations.md#ed19) |
| <a id="np05"></a>NP05 · Reconcile a peer occurrence | A mounted reader must recover the right revision and qualify its own selection after a duplicate, gap or stale delivery. | [DS04](#ds04) · [DS05](#ds05) · [DS09](#ds09) · [DS10](#ds10) · [Two editable occurrences](../specifications/block-synchronisation.md#scenario-b) |
| <a id="np06"></a>NP06 · Finish a manual Save | The Document session must establish which revision reached its opened filename while later edits may have accumulated. | [DS08](#ds08) · [DS09](#ds09) · [Manual Save](../constitution/engineering-requirements.md) |
| <a id="np07"></a>NP07 · Resolve one input event | The current native, SDK or editor recipient needs a single disposition for this event. Check its route and ownership against the current mount, preserve native handling where appropriate, and consult only applicable bindings. | [DS11](#ds11) · [Gateway contract](../specifications/interaction-runtime.md#precedence) |
| <a id="np08"></a>NP08 · Activate or return from a mode | The entering child needs the intended operation and a recoverable source. Its parent needs either a valid resumption or explicit invalidation. | [DS11](#ds11) · [CC04](coherence-cadence-passports.md#cc04) |
| <a id="np09"></a>NP09 · Resolve passage evidence | A search hit, viewer mark or agent handle must lead to one verified source, revision and range under current disclosure. Resolve the given locator directly. Preserve ambiguity, partial coverage and stale outcomes. | [DS12](#ds12) · [EF13](extension-first-audit.md#ef13) · [CC05](coherence-cadence-passports.md#cc05) |
| <a id="np10"></a>NP10 · Admit a reviewed effect once | The receiving owner checks identity, base revision, dependency, permission and any existing outcome for the proposal. Return the prior outcome on a valid retry. Recovery and multi-owner atomicity remain proposed. | [DS04](#ds04) · [DS07](#ds07) · [CC06](coherence-cadence-passports.md#cc06) · [EF15](extension-first-audit.md#ef15) |
| <a id="np11"></a>NP11 · Match and admit a participant | A caller supplies a proposed role, participant and operation. Look up both declarations and compare the required form and capability. The owner inspects the affected relationship on the staged result and checks current authority before publishing. | [DS13](#ds13) · [CC08](coherence-cadence-passports.md#cc08) · [Cited Figure example](../specifications/relational-contracts.md#exercise) |

## Structure records

DS01–02 use existing Phase V investigations as baselines. DS03–10 identify questions to take into Phase VI. In each record, evidence describes current or historical code; the proposed arrangement, acceptance conditions and performance consequences belong to the reconstruction. A named responsibility may be a field or a short-lived value inside another structure.

Each passport pairs **What can be trusted** with **When it becomes trustworthy**. Name the fact a consumer may rely on, its scope, and the completed operation that first establishes it or restores it after invalidation. Give separate pairs where facts become reliable at different times. The Text Block field and Cell sequence share the [accepted mutation cadence](coherence-cadence-passports.md#cc01). Box and fragment caches have an [occurrence-local measurement cadence](coherence-cadence-passports.md#cc02). The design and evidence statuses record how far these proposed guarantees have been verified.

<a id="ds-cell-sequence"></a>
<a id="ds01"></a>
### DS01 · Resident Cell Sequence

The architect’s example names this structure **DS-CELL-SEQUENCE**. Both identifiers refer to this passport. Doubly linked Cells are the candidate for efficient local editing and traversal. [NP01](#np01) · [CELL](../ontology/entity-catalogue.md#cell) · [PROP](../ontology/entity-catalogue.md#prop)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | A caret inspector asks which Properties contain a Cell. Store ordered Cells with current character index and UTF-16 start. Keep one master Property collection per resident Text Block, direct first/last Cell references and inverse start/end arrays. A comparison of endpoint indexes answers containment without walking the DOM or populating per-Cell coverage lists. |
| What can be trusted | Within a live materialisation, neighbour links are reciprocal, each Cell index and encoding offset locates its value, and bound Property endpoints agree with the inverse arrays. |
| When it becomes trustworthy | On materialisation, once the owner has built the sequence and bound its endpoints for the declared revision. After a splice, once it has repaired links and endpoints, swept displaced positions and exposed that coherent revision. Retiring a Cell ends reliance on its handle. |
| Authority, integrity, coherence and lifetime | The materialisation owns the sequence. A splice repairs affected inverse links and sweeps changed suffix positions before publication. Consumers can trust indexes and references only within that live materialisation and revision. Release detaches bindings. |
| Maintenance, memory and serialisation | Allocation scales with resident Cells, Properties and endpoint associations. Count suffix visits separately from requested containment scans. Persist text, units, affinity and recoverable bounds. Rebuild object references on open. |
| Candidate and alternatives | Linked Cells give direct next/previous traversal and local rewiring once the edit gap is known. A known Cell exposes its cached index directly. Finding a Cell from an arbitrary index can require a walk. An array gives direct indexed access and shifts references on insertion. A chunked sequence trades shorter shifts for chunk lookup and splitting. A rope adds subtree counts and balancing. A piece table retains source buffers and edit spans and needs a way to resolve resident endpoints. Compare each at the same endpoint and coordinate fidelity. |
| Decision basis and workload | Judge human legibility, historical Speedy experience, representative Block workloads and comparative measurements. Use the same short scholarly paragraph, long Block and densely overlapping annotations for caret-local typing, random index jumps, bulk paste/delete and replacement with a different UTF-16 width. Count neighbour hops, suffix writes, endpoint repairs, allocations, latency and retained bytes after closing the last mount. |
| Evidence at the recorded baseline | The imperative editor knits links **and** inserts into an array. The current resident implementation indexes an array directly. These give concrete baselines for the two lookup directions. [Imperative insertion](../../src/blocks/standoff-editor-block.ts#L1127) · [Resident indexed access](../../src/block-tree/resident-cells.ts#L242) · [Speedy and imperative Block containment](../archaeology/core-editor-lineage.md#containment) · [EW01–02](../verification/core-editor-workloads.md#containment) |

**A splice through the candidate.** Insert 😀 between the known Cells a and b in `ab`. The owner stages the change from `ab` to `a😀b` in the Block’s plain-text field. Connect a ⇄ 😀 ⇄ b. The new Cell has scalar index 1 and UTF-16 width 2. The surviving b moves from scalar index 1 to 2 and UTF-16 start 1 to 3. A Property starting on b retains the same endpoint object. Deleting 😀 reconnects a and b; any Property anchored on the deleted Cell must first be transferred or retired under its type policy. Test the same invariants at the head, tail and sole Cell. A scalar splice is the internal operation; a user’s single-character gesture can cover several scalars.

A Cell’s logical index and the native Property boundary arrays remain available when an annotation renderer is withdrawn. A text edit can rely on its established endpoint policy. If the owner cannot safely maintain an unfamiliar range under a proposed edit, qualify or decline the dependent operation before publication. Ordinary traversal and containment need no capability enumeration. [Category contracts](capability-independence.md#lineage)

Geometry reuse requires a valid occurrence and layout generation. A direct Cell-to-SPAN binding can eliminate DOM discovery in that mount. A second mount may lay out the same Block at a different width. [Occurrence-local geometry](#ds02)

<a id="ds02"></a>
### DS02 · Occurrence-local geometry

Phase V proposal. [NP02](#np02) · [OCC](../ontology/entity-catalogue.md#occ) · [GEOM](../ontology/entity-catalogue.md#geom)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | A decoration and a later vertical navigation action both need measured line geometry. Keep current boxes/fragments, the prior comparable measurements and a layout generation at the mounted occurrence. Reusing them eliminates repeated layout reads for compatible requests. |
| What can be trusted | A cached box describes the measured fragment in one mounted occurrence and coordinate space for a particular layout generation. |
| When it becomes trustworthy | Once the occurrence installs the completed measurement for that generation. A wrap, font or other relevant layout change invalidates affected boxes until the next measurement. Publishing text alone cannot establish their positions. |
| Authority, integrity, coherence and lifetime | After text DOM writes, a coordinated pass measures the affected lines and installs coherent geometry before dependent paint. Font, reflow, transform and mount generation qualify validity. Discard stale callbacks and release the cache on unmount. |
| Maintenance, memory and serialisation | Memory follows covered runs, fragments and retained generations. Count peak bytes, duplicate reads, unused premeasurement and frame cost. Geometry has no durable encoding requirement. |
| Alternative, workload and measurements | Compare direct on-demand reads and a bounded upfront pass using identical output, warm and cold caches, two readers at different widths and an interior rewrap with fixed endpoints. |
| Evidence at the recorded baseline | [Speedy offset cache and consumer](../archaeology/core-editor-lineage.md#strategic-measurement) · [Phase VIII measurement](../verification/core-editor-workloads.md#frame-cost) |

<a id="ds03"></a>
### DS03 · Authoritative resident Block state

Phase VI candidate. [NP01](#np01) · [NP03](#np03) · [BLOCK](../ontology/entity-catalogue.md#block) · [TEXT](../ontology/entity-catalogue.md#text)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | To admit an edit, resolve scoped Block identity to the current content, structural ownership and revision. Start with one owner-controlled record and explicit child/placement identities where needed. This removes the need to reconstruct text from mounted views or choose between disagreeing copies. |
| What can be trusted | The Text Block’s plain-text field equals its accepted text layer, including when the Block has no mounted editor. |
| When it becomes trustworthy | On creation or load, the owner initialises the field before exposing the Block. On every accepted text change, the owner updates the field before publishing the changed revision or notifying readers. |
| Authority, integrity, coherence and lifetime | The resource mutation operation checks the preimage and owning relationships, stages the affected records and publishes coherent content and revision together. Release editing leases independently of dirty content and history needed by the resource. |
| Capability Independence | On validated native load, readers can trust retained type, payload, children and recoverable Property bounds even if only a fallback is available. Provider withdrawal or replacement changes the available operations. The owner preserves authored IDs, revision and provenance across that transition. [Restoration witness](capability-independence.md#contraction) |
| Maintenance, memory and serialisation | Count bytes copied and retained aliases for long Blocks. Inline objects and shared placements constrain fallback. Save the authored logical content and structure through the resource codec. Rebuild local lookup handles on load. |
| Alternative, workload and measurements | Compare direct lookup in the existing owner with separate per-view canonical copies. Open two occurrences, edit, close both before Save, reopen and verify one authoritative result and bounded affected-record reads. |
| Evidence at the recorded baseline | The imperative Block stores a string and refreshes it by joining Cells. The resident splice constructs the next string from the previous value and the edit bounds. Both approaches allow a direct field read. [Imperative field](../../src/blocks/standoff-editor-block.ts#L44) · [Cell join](../../src/blocks/standoff-editor-block.ts#L1221) · [Resident splice](../../src/block-tree/resident-cells.ts#L299) · [ContentRecord](../../src/block-tree/types.ts#L24) · [Resident admission](../../src/block-tree/repository.ts#L409) |

<a id="ds04"></a>
### DS04 · Accepted mutation description

Phase VI candidate. [NP03](#np03) · [NP05](#np05) · [TX](../ontology/entity-catalogue.md#tx) · [BLOCK](../ontology/entity-catalogue.md#block)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | A peer asks what changed since its known revision. Describe the affected owner, before/after revisions, accepted splice or structural map, and changed Property identities when required. A consumer can apply that result without diffing two entire Documents. |
| What can be trusted | The description identifies the change the owner accepted between the stated base and result revisions. |
| When it becomes trustworthy | Once the owner commits the described change. A peer can apply it directly only while its represented revision matches the base. |
| Authority, integrity, coherence and lifetime | The admitting owner creates the description after successful validation. A subscriber can consume it only against the declared base. Duplicate delivery has no second effect. Release it after delivery unless a distinct history or replay owner explicitly retains it. |
| Maintenance, memory and serialisation | Size follows affected records and payload. Count copied text and references that keep preimages alive. The local delivery value needs no general wire format. Any durable journal will need separate identity and replay rules. |
| Alternative, workload and measurements | Compare a scoped change description with rereading the changed Block. Deliver a small edit, a split and a duplicate, then a revision gap. Count bytes and recoveries, and verify selection mapping. |
| Evidence at the recorded baseline | [Current change fields](../../src/block-tree/repository.ts#L326) · [Publication handoff](../specifications/block-synchronisation.md#presentation-timing) |

<a id="ds05"></a>
### DS05 · Occurrence registry

Phase VI candidate. [NP03](#np03) · [NP05](#np05) · [OCC](../ontology/entity-catalogue.md#occ) · [BLOCK](../ontology/entity-catalogue.md#block)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | Reveal or update a particular mounted occurrence. Retain a mount handle and generation by occurrence key. Where delivery starts from a Block, consider a small collection of its live occurrence handles. This avoids searching the desktop or traversing the DOM. |
| What can be trusted | A registered handle resolves to the live occurrence under the recorded mount generation. |
| When it becomes trustworthy | Once the host finishes registering that mount. Release or replacement ends the guarantee for the old handle. |
| Authority, integrity, coherence and lifetime | The host registers on mount and removes that same generation on release. Replacing a mount invalidates callbacks for the old handle. The registry can answer where to present content. The resource owner alone admits edits. |
| Maintenance, memory and serialisation | Memory follows active handles and required reverse associations. Count register/release work, generation tombstones and leaked DOM references. Durable placements can be referenced separately. Never serialise DOM or mount handles. |
| Alternative, workload and measurements | Compare a single live registry with deriving a Block-to-occurrence route from scoped subscriptions. Mount five related and five unrelated peers, replace one under the same key, and deliver late work. |
| Evidence at the recorded baseline | [Current mount registration and release](../../src/runtime/mounts.ts#L52) · [Independent occurrences](../specifications/core-editor-occurrences.md) |

<a id="ds06"></a>
### DS06 · Scoped subscriber collections

Phase VI candidate. [NP03](#np03) · [SYNC](../ontology/entity-catalogue.md#sync) · [OCC](../ontology/entity-catalogue.md#occ)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | Deliver a relevant change to interested consumers, including nonvisual readers. Begin with owner/interest-scoped collections of callbacks and explicit release handles. Avoid asking unrelated subscribers to inspect and decline every change. |
| What can be trusted | Under the proposed delivery rule, each invoked handle belongs to the publication’s owner and interest scope and is still subscribed. |
| When it becomes trustworthy | The publisher establishes eligible membership at publication start and checks that a handle remains live before calling it. Registrations during delivery first qualify on the next publication. |
| Authority, integrity, coherence and lifetime | The publisher owns membership. Registration, release and publication define when changes to the collection take effect. Candidate rule: use membership at publication start, skip released handles before invocation, and admit new handles on the next publication. Test reentrancy. |
| Capability Independence | Only an activated consumer with a live subscription receives scoped changes. Once its registration is released, skip its callbacks, including work queued by a superseded owner. Count callbacks and retained handles after withdrawal while unrelated typing continues. [Binding cadence](coherence-cadence-passports.md#cc03) |
| Maintenance, memory and serialisation | Count entries, per-delivery copies and callback invocations, including early returns. Release the last empty collection. Callbacks and subscriber interests are session state. |
| Alternative, workload and measurements | Compare the existing general notification set with a simple per-owner list. Vary unrelated and interested subscribers independently; measure register/teardown, steady delivery and retained handles. Reuse DS05 if ownership and lifetime actually coincide. |
| Evidence at the recorded baseline | [Repository subscriber sets](../../src/block-tree/repository.ts#L511) · [Subscription API](../../src/block-tree/repository.ts#L660) |

<a id="ds07"></a>
### DS07 · History and inverse operations

Phase VI candidate. [NP04](#np04) · [TX](../ontology/entity-catalogue.md#tx) · [REV](../ontology/entity-catalogue.md#rev)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | Undo a deletion after the originating mount closes. Retain the affected preimage, inverse data for text/Properties/placements, forward intent where Redo needs it, and commit identity. Capture information at admission while it still exists. |
| What can be trusted | An admitted history entry retains the preimage needed to reverse its recorded change. |
| When it becomes trustworthy | Once the owner has captured the preimage and committed the edit with its history entry. Undo also requires a compatible current state and a retained entry on the applicable branch. |
| Authority, integrity, coherence and lifetime | History owns admitted entries and branch lifetime. Failed admission creates no entry. Restore in the relevant owner through canonical admission. Eviction ends the promised undo range and releases retained bytes. A live Cell pointer cannot serve as the sole preimage. |
| Maintenance, memory and serialisation | Cost follows retained text, property values and structural deltas across entries. Compare creating, retaining, restoring and discarding a branch. Session Undo and durable historical citations have different retention promises. |
| Alternative, workload and measurements | Compare small inverses with snapshots of affected records; sharing chunks can reduce retained bytes but add copy and materialisation work. Delete a heavily annotated range, evict the mount, Undo, Redo and discard a branch. |
| Evidence at the recorded baseline | [Current stored forward/inverse representation](../../src/block-tree/undo-storage.ts#L19) · [Existing parity and eviction tests](../../src/block-tree/undo-storage.test.ts#L33) |

<a id="ds08"></a>
### DS08 · Document dirty state

Phase VI candidate. [NP06](#np06) · [DOC](../ontology/entity-catalogue.md#doc) · [STORE](../ontology/entity-catalogue.md#store)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | The tab asks whether its opened Document has unsaved authored changes. Give it a cheap per-Document status or current/saved-generation comparison. This removes serialisation and whole-Document comparisons from typing. |
| What can be trusted | A Document’s dirty indicator reflects its current authored state under the session’s saved-baseline policy. |
| When it becomes trustworthy | Once the session initialises the baseline on open, then with each accepted authored change. Manual Save advances the baseline only on successful completion for its captured generation and destination. A later edit remains dirty. |
| Authority, integrity, coherence and lifetime | An accepted authored change updates the affected Document. Manual Save binds success to the captured generation and destination. An intervening edit stays dirty; a failed save preserves the previous saved baseline. Release status when the Document session ends safely. |
| Maintenance, memory and serialisation | Constant-size status per open Document plus any in-flight save binding. Count status reads and unrelated tab updates. The tab indicator is derived. Storage binding and saved baseline may carry separate persistence obligations. |
| Alternative, workload and measurements | Compare an explicit flag with deriving status from DS09 and the saved generation. Edit while Save is in flight, fail the save, retry, and verify both filename and dirty state with unrelated tabs open. |
| Evidence at the recorded baseline | [Current native-session status](../../src/persistence/native-session.ts#L55) · [Manual save convention](../constitution/engineering-requirements.md) |

<a id="ds09"></a>
### DS09 · Resource revisions

Phase VI candidate. [NP01](#np01) · [NP03](#np03) · [NP04](#np04) · [NP05](#np05) · [NP06](#np06) · [REV](../ontology/entity-catalogue.md#rev) · [BLOCK](../ontology/entity-catalogue.md#block) · [DOC](../ontology/entity-catalogue.md#doc)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | Check a preimage, qualify a saved snapshot and order local delivery by reading a scoped owner revision. Expose narrower text or layout freshness only when its caller needs different invalidation. This avoids hashing or rechecking unrelated content. |
| What can be trusted | A revision identifies an accepted state within its declared owner and lifetime. |
| When it becomes trustworthy | Once the owner exposes the token with the coherent state it names. A token from an earlier state can identify that state while retained, even after a newer revision becomes current. |
| Authority, integrity, coherence and lifetime | The authority advances the relevant revision on accepted changes. Consumers compare tokens within their declared scope. Undo restores authored values at a newly accepted state. An old revision becoming numerically equal in another session must not certify freshness. |
| Maintenance, memory and serialisation | Count tokens per owner and updates per mutation, including placement-only changes. Session counters may expire on reopen. Durable citations need a resolvable version or captured proof with an explicit lifetime. |
| Alternative, workload and measurements | Compare per-owner generations to global invalidation; add separate field generations only when ordinary changes demonstrably trigger unrelated work. Change one Document while another has a delayed edit and Save. |
| Evidence at the recorded baseline | [Owner generation advance](../../src/block-tree/repository.ts#L586) · [Content and inline revisions](../../src/block-tree/types.ts#L24) |

<a id="ds10"></a>
### DS10 · Occurrence reconciliation state

**I-C2A implementation binding.** A mounted Segment retains its last immutable header and native declaration. Reverse run membership locates the contributions affected by replacement or withdrawal. Geometry requests remain occurrence-local, and subsequent wrapped lines may depend on the changed metrics. Style installation is shared by browser Document while eligibility belongs to each mounted root. The last consumer releases the installation. [Run and stylesheet ownership](../verification/emergence-ic2a/report.md) · [Independent release and cost checks](../verification/emergence-ic2a/independent-review.md)

Phase VI candidate. [NP05](#np05) · [OCC](../ontology/entity-catalogue.md#occ) · [SEL](../ontology/entity-catalogue.md#sel) · [SYNC](../ontology/entity-catalogue.md#sync)

| Passport field | Design and justification |
|---|---|
| Operation, inputs, simplest arrangement and work avoided | Apply a compatible change, recognise a duplicate, or recover a missed update. Keep the occurrence generation, last represented resource revision and local bookmark. Use the accepted map when the base matches, and reread scoped state when continuity is lost. |
| What can be trusted | An occurrence’s represented revision names the content it has actually reconciled. |
| When it becomes trustworthy | Once the occurrence successfully installs that content and maps its bookmark or marks it unresolved. A delivery gap leaves the last represented revision in place until recovery succeeds. Release ends the mount’s guarantee. |
| Authority, integrity, coherence and lifetime | The occurrence advances its represented revision only after local reconciliation succeeds. A pending IME preimage is private. On conflict expose recovery, restore or qualify the selection, and discard stale callbacks after release. |
| Maintenance, memory and serialisation | Memory follows live bookmarks, pending changes and justified buffers. Bound or discard replay backlog; count cold rereads and full materialisations. Durable authored arrangements have separate storage. Rebuild mount-local reconciliation state on reopen. |
| Alternative, workload and measurements | Compare incremental patching with a fresh Block read. Duplicate, skip and reorder changes across native and specialist peers; close one during recovery. Check text, directed selections, allocations and absence of echoed mutations. |
| Evidence at the recorded baseline | [CodeMirror preimage check](../../src/features/standoff-code-mirror/controller.ts#L39) · [Peer resynchronisation](../../src/features/standoff-code-mirror/controller.ts#L119) |

<a id="ds11"></a>
### DS11 · Occurrence interaction state

| Passport field | Proposed design and justification |
|---|---|
| Operation and representation | For an active occurrence, keep a short parent-linked chain or small stack of exclusive contexts. The leaf supplies the current interpretation. Each frame retains its intended operation, directed source bookmark, owner and mount generation, and only the bindings and pending handles it needs. Keep independent augmenting intentions in a small keyed collection on the owning editor context. One occurrence with no optional mode can use its existing input policy directly. |
| What can be trusted | The active leaf identifies the eligible local interpreter for the event families it claims. A suspended parent retains the source and operation it captured. Compatible augmentations identify the particular source operation they may affect. The retained bookmark describes a source at a stated revision. |
| When it becomes trustworthy | Install a frame after successful entry checks. Restore it after checking the live owner and mapping the bookmark or confirming its revision. A generation change, lost target, provider withdrawal or ambiguous map ends the corresponding guarantee. Check current permission at acceptance. [Transition cadence](coherence-cadence-passports.md#cc04) |
| Maintenance and lifetime | Push on entry, pop on exit and cancel owned pending work on invalidation or unmount. Release endpoint references when disarmed. Coalesce a single transition’s focus, binding and subscription updates. Durable material consists of accepted edits and authored configuration under their respective owners. The active mode chain has occurrence lifetime. |
| Alternatives and cost | A single enum suffices for one exclusive choice but combining nested choices with independent bold and italic multiplies cases. A stack alone cannot represent independent intentions economically. Start with direct references and a small active set. Compare memory per active occurrence, transition and cleanup cost, scopes visited per event, and dormant work as registered type count grows. |
| Verification | Exercise nested cancellation, a removed parent, a peer edit during IME and a late result after provider replacement. Verify exactly one disposition and at most one accepted source edit per text commit, zero dormant discovery calls and no unrelated repository snapshots or geometry reads. [Existing bounded SDK witness](../../src/input/code-mirror-input.test.ts#L93) · [SDK qualification cases](../specifications/sdk-interactions.md) |

<a id="ds12"></a>
### DS12 · Revision-qualified passage evidence

| Passport field | Candidate arrangement and operational justification |
|---|---|
| Operation and owner | A reader opens evidence from a search hit, table row or protocol response. Keep a reference to source origin, resource/Block, source revision or fingerprint, coordinate unit and range, plus proof of the selected content where needed. Derived extraction owns its passage map. The resource owner resolves the live target. Exchange-scoped handles refer to disclosed evidence and expire with their exchange. |
| What can be trusted | A captured span describes the identified input and unit. It can support multiple downstream readers of the same permitted revision. Equality of two embedding vectors or a repeated text hash alone cannot establish resource identity, current permission or passage location. |
| When it becomes trustworthy | The extractor checks source identity, bounds and fingerprint before publishing a complete generation. On opening, recheck source, current disclosure and selected range. A changed source invalidates current navigation until resolved. Retained historical proof can remain valid for the cited edition. |
| Maintenance and alternatives | Keep byte/source hashes separate from reusable extraction or embedding input hashes. Partition derived records by extractor, chunker and provider profile as required. Evict caches or revoke handles independently of authored citations. Compare direct verified reread with retaining a compact span map. A Document-wide cached projection on every keystroke has no demonstrated caller. |
| Verification and cost | Duplicate the same words in two Blocks, alter one, hide the other and upgrade the embedding model. Count source reads, map bytes, invalidations, failed disclosures and stale hits. Check release and interrupted generation publication. [Passage builder](../../src/retrieval/passages.mjs) · [Retrieval exercise](extension-first-exercises.md#e08) |

**Existing passport consequences.** DS03 owns maintained text independently of a specialist provider. DS04 describes an accepted local change and cannot certify completion by another owner. DS05/06 bind active occurrences and callbacks, DS11 retains only the current eligible interaction. Bind optional providers outside these reads. Reuse DS09 revisions as freshness inputs only inside their declared owner scope. [Cost and revision dispositions](extension-first-audit.md#ef06)

<a id="ds13"></a>
### DS13 · Relational role declarations

| Passport field | Proposed arrangement |
|---|---|
| Operations and representation | Keep each type’s short lists of accepted and offered roles alongside its registered category descriptor. Resolve a known relation kind, compatible version and role directly. Iterate the selected types’ lists to intersect their offered forms. Use the existing owner’s placement or reference records for instance facts. |
| Computation eliminated | A menu and drop target can reuse the same role match for the same revisions. Neither needs to enumerate every installed renderer or maintain its own catalogue of viable pairs. |
| What becomes trustworthy, and when | After registration validates names, version, role references and compatible bounds, a descriptor can answer which roles a type offers. After both declarations match, a preview can report conditional eligibility for its recorded inputs. Only successful owner admission establishes the current authored relationship. None of those steps grants a caller permission. |
| Ownership, cost and invalidation | Providers supply declarations with their registration lifetime. The host may retain a match for one interaction and the dependency revisions it inspected. Drop it on a participating declaration, instance or grant change, cancellation or release. Registration space grows with declared roles. A proposal temporarily holds its affected participants and required witnesses. A wide Table change can legitimately involve all affected rows. |
| Durable form | Save authored roles, endpoints, order where meaningful, and provenance through the qualified owner representation. Rebuild registration lookups and previews. Opaque older facts may survive independently of an active descriptor. |
| Alternative and workload | Start with short lists and keyed descriptor access. Compare a reverse role index only if wide discovery menus measurably need it. Measure registration, cold and repeated discovery, replacement, release and retained bytes. Hold a Figure fixed and grow unrelated Blocks and providers. Compare a single reference replacement with a Table column change. |

[Existing host slots and Spread checks](../specifications/relational-contracts.md) · [Trust and stale-preview cases](../verification/requirements-readiness.md#rt08)

### Chrysalis I · refined DS01–10 profile

For the trial implementation of DS01, follow the [optional Cell directory](../chrysalis-i/core/cell-directory.ts) from lazy lookup through the accepted splice and release. For DS03, follow [text preparation and installation](../chrysalis-i/core/text-buffer.ts) and [Property index maintenance](../chrysalis-i/core/properties.ts) into [Document publication](../chrysalis-i/core/document.ts). The linked-Cell candidate above remains a historical comparison.

DS03 owns authoritative text and Document Standoff records with independently identified Block-local segments. I1-D indexes each Block’s ranges by ID, by affinity-bearing gap and by overlap. DS04 publishes the splice with explicit creation, retirement or referent changes. DS07 retains the splice and numeric exception images across client disposal. DS04 and DS07 share immutable records. [I1-D ownership and qualification](../chrysalis-i/DELTA-AND-ANCHORAGE.md) DS08 compares saved and current history tokens. DS01 can be complete or partial per OCC. DS02 retains compatible coordinate-only footprints in the presentation after subordinate DOM/Cell release. A provisional extent can guide scrolling but cannot answer a caret hit. [Reference and alternatives](../specifications/chrysalis-i/algorithms.md) · [Evidence gates](../specifications/chrysalis-i/experiments.md)

**Managed text proposal.** DS03 holds participating text. A layer owns addressable contributions and view mappings; DS01 Cells can be absent. DS04/07 describe the canonical splice and binding transition at promotion or demotion. DS02 also qualifies geometry against the presentation generation when a label or delimiter changes wrapping without a text revision. [CI-F30 contract](../specifications/chrysalis-i/text-layers.md)

**CI-F31/F32 · proposed rendering inputs.** DS01 retains logical character addresses even when an occurrence hosts an alternative inline graphic. DS02 publishes measured glyph/line fragments once for navigation and overlays. Compact, revision-qualified token groups belong to ephemeral layers and can release graphics independently of source text. [Types and cache lifetimes](../specifications/chrysalis-i/types.md#glyph-units) · [Damage and release](../specifications/chrysalis-i/algorithms.md#glyph-damage)

<a id="chrysalis-state-topology"></a>

### AS-IS · Chrysalis I implementation and state topology

This record describes the implementation examined against control `ea93f22c`. DS01–13 above include proposed structures. In the running Chrysalis trial, a reader may hold Cells for individual scalars, while the writer can maintain annotations on a Block with no Cell projection at all. A DOM occurrence can also subscribe directly to its editor.

| Authority and owned state | Dependants and reason for the representation | Writer, coherence and release |
|---|---|---|
| Semantic registry owns admitted Block definitions and annotation policies. | Both families share one key namespace. Role counts use the installed rule object as a key. Extension callbacks retain their identity. | Freeze copied declarations in a private batch, then install both families. A failure leaves earlier definitions available. Registries can outlive a runtime. [Registry](../chrysalis-i/core/registry.ts) |
| The runtime owns the active node map, first-admission ranks and one writer per text-bearing owner. | Lookup needs current membership. Future admission must also know which identities were ever used. Saving enumerates live references in original order even after undo reactivates a node. The set of owners with a declared root is only needed during cold admission. | At admission resolve endpoints after all nodes exist, check the forest, then transfer restored text and marks to the writer. Assembly activation reinstalls the same node/editor. Disposal closes writers and live channels before clearing active membership and identity reservations. [Graph](../chrysalis-i/core/graph.ts) |
| A node holds ordered targets, its owning parent and role, and counts per declared rule. | Enumerating children, climbing to a root and checking both endpoint cardinalities have different access patterns. A reference edge contributes counts without giving its target another owning parent. | Outside an installer the child's parent agrees with the parent's sequence. Installing a move updates list, pointer and counts together. Reversing it uses the original lists and indices. A compound edit can replace whole affected lists and must release old occurrences before mounting new ones. [Node](../chrysalis-i/core/graph-node.ts) · [Move](../chrysalis-i/core/ownership-move.ts) · [Assembly](../chrysalis-i/core/structure.ts) |
| A Document writer owns the active Block states, owner revision, history stacks and saved/current content identities. | All bound editors share the writer. A fresh publication number orders deliveries. The content identity can return to a saved value on undo. Retained history gauges cover both stacks. The redo subset lets a new branch discard many undone entries without reading each payload. | Admission uses the expected revision and the busy guard. The installer updates text, relationships, Properties and history before publishing. Capture sequence orders asynchronous save acknowledgements. Restored-ID sets are cleared after binding, separately from the allocator. DF01 and DF02 describe two lifetime exceptions. [Writer](../chrysalis-i/core/document.ts) · [Defects](../verification/design-assurance/deferred.md) |
| Each Block's buffer owns its leaf strings. Each leaf owns a scalar length and sparse index of supplementary characters. | A leaf-local conversion needs only the supplementary starts. Two cumulative ends per leaf locate the same gap from either coordinate space. The optional whole-string cache serves export. | Preparation retains the old authority and returns an installer for that version. A width change can rewrite directory ends through the Block suffix while reusing surviving strings and indexes. Edited content invalidates the whole-string cache. Neither scope includes other Blocks. [Buffer](../chrysalis-i/core/text-buffer.ts) · [Coordinates](../chrysalis-i/core/coordinates.ts) · [Directory replacement](../chrysalis-i/core/directory.ts) |
| Each Block's Property store owns records keyed by writer-allocated IDs. Records borrow registry policies and currently installed endpoint handles. Its anchor directory owns shared handles. The interval tree borrows them. | An ID lookup, a cut-boundary query and an overlap query require different indexes. An interval subtree stores its furthest end as a handle so order-preserving suffix translation also moves its summary. Only exceptional rebindings and retirements need history images during replacement. | Remove old interval membership while its keys still sort correctly, detach consumed endpoints, translate surviving handles, then attach the new memberships. Endpoints cease to be interned when the last start/end borrower releases them. Read numeric snapshots at the desired revision. [Properties](../chrysalis-i/core/properties.ts) · [Anchors](../chrysalis-i/core/anchors.ts) · [Interval tree](../chrysalis-i/core/intervals.ts) · [Range policy](../chrysalis-i/core/ranges.ts) |
| Each optional Cell projection owns a cursor and pages of scalar slots, and borrows a range reader and subscription. | One page's scalar capacity bounds the allocation on a miss. The exclusive end locates the page by binary search. Retained references distinguish equal adjacent scalars and survive edits. A sparse array can hold two survivors with an unmaterialised insertion between them. | A committed splice transfers survivor references before repairing cumulative ends. Both early reads and subsequent delivery consult the same revision cursor. Explicit disposal withdraws and clears the directory. [Projection](../chrysalis-i/core/cells.ts) · [Directory](../chrysalis-i/core/cell-directory.ts) |
| The public character view derives one gap table per demanded Text editor. It retains the last exact text and an ordered scalar gap per character boundary. | Character indexing and placement use the table. Reverse lookup is a binary search and can disclose an interior gap. One whole-text segmentation on demand preserves context across TextBuffer leaves. | A changed text replaces the table on the next request. Every returned view is guarded by the owner revision. The cache holds the editor weakly and subscribes to nothing. The native writer receives translated anchors under its original admission and history rules. [Character view](../chrysalis-i/sdk/character-standoff.ts) |
| A channel owns individual listener registrations. | Subscribing the same callback twice yields independent withdrawal handles. Snapshotting registrations fixes the eligible population and a membership check respects withdrawal during dispatch. | Charge attempted delivery before calling the receiver. Withdraw a failing registration before its failure callback. On closure clear the set before running close hooks. The writer decides which channel to visit. [Channel](../chrysalis-i/core/subscriptions.ts) |

**Debugging a compound edit.** Start at `commitStructuralEdit` while the original text and membership are still readable. A refused plan must leave those values and the revision intact. At `createAssemblyReplay` each touched node has an original and a proposed image. Inspect the images before changing direction on undo. Inside `#installAndPublishEdit`, stop before the Block listener, the relationship listeners and the owner listener to inspect their observation order. A structure-only edit omits the Block delivery. An explicit same-slot assembly still visits the affected parent in two phases. A single same-slot move returns an unchanged receipt.

**Tracing a mounted editor.** A storage acquisition reserves a filename before I/O. After wire validation the resolver binds an owner and lends the actor a revocable lease. Each occurrence receives a text port under that lease. Provisional composition retains the original revision and range locally until commit. The Chrysalis text view maintains occurrence-local native Ranges and batches pending mark IDs for a frame. The shared geometry cache described by DS02 is a separate design proposal. Closing a view releases its listeners. A manual save takes a separate pin and acknowledges the captured content identity after storage. The last pin removes both file and owner bindings. [Resolver](../chrysalis-i/application/resolver.mts) · [Lease](../chrysalis-i/application/lease.mts) · [Input gateway](../chrysalis-i/html/gateway.ts)

### Foundational consolidation · 9 December 2026

The preceding table records the earlier implementation under review. In the consolidation candidate, a root establishes DOC independently of DS03 text. DS07 owns the stacks and retention gauges, and an entry that can activate a node owns a [replay hold](../ontology/glossary.md#term-replay-hold). DS08 derives dirty state from the current and acknowledged identities. DS09 keeps content and relationship modification stamps separately at installation. NP03 publishes the resulting state and expires its target-scoped detail before terminal release. DS01 reads refuse reversible retirement, resume on restoration and end at final closure. The [updated topology table and diagrams](../verification/foundational-design-consolidation/architecture.md) name each writer, borrower, invalidation and failure boundary. The [controlled graph comparison](../verification/foundational-design-consolidation/graph.md) reproduces the previous discrepancies.

## I5-A · Standoff header and segment indexes

| State | Owner and lifetime | Maintenance and observable guarantee |
|---|---|---|
| Immutable header and authored rank | A Block or its Document owns the identity. Its writer retains the header while live or referenced by replay. | One table holds the current header. A type index yields active headers without reading extents. |
| Segment binding, header membership and distinct target counts | Writer catalogue for one residency | A move preserves the segment ID and changes its current target. Counts for Document-owned headers make header damage proportional to distinct target Blocks. Block ownership supplies its target directly. |
| Range or point at a Block-local scalar gap | Target Block's anchor and interval indexes | A splice translates the surviving suffix. Only lifecycle exceptions change membership. The catalogue joins a hit to its header by ID. |
| Reversible header/binding images and Block-local changes | Document journal across both replay stacks | One inverse restores membership, anchors and content token. Payload size is captured at header admission. Dropping an entry releases its charge. |
| Saved Block projection | Derived index edition owned by its storage host | A reader pins an edition and fetches a descriptor, relevant text and annotation rows, and distinct headers. The mounted occurrence owns its browser ranges. |

At NP03 the installer updates every participant, stamps content, journals the inverse and exposes all target deltas before a listener runs. The exceptional detail index is built separately on first demand for each delta. Owner closure clears the catalogue and revokes its reads. [Writer and compound publication](../chrysalis-i/core/document.ts) · [Index implementation](../chrysalis-i/core/standoff.ts) · [Independent qualification](../verification/i5/anchorage-review.md)

During I5-A consolidation the split planner lost its references to the authoritative Maps. Its port checks the header's ownership and returns a frozen binding for a touched extent. It can stage a new extent using the writer's allocator. Only catalogue installation changes membership. The authored rank orders headers and sibling Segments. For tied ranks the admitted array position survives mutation, history replay and manual capture. A derived index built with the former tie rule requires a rebuild. [Identity review](../verification/i5-consolidation/review.md) · [Split planner](../chrysalis-i/core/semantic-split.ts)

The writer prepares a fresh edit or replay before entering its callback-free installation. After the journal, participant revisions and owner revision agree, BlockPublication establishes all target deltas before delivering any. The primary participant has a direct slot. Additional participants share a transaction-local map, and a detail request indexes only the exceptional changes for its delta. Owner delivery can still inspect Block detail. The writer expires those slots before releasing discarded history. [Publication](../chrysalis-i/core/block-publication.ts) · [Writer](../chrysalis-i/core/document.ts)

## I5-B · whole-Block descriptors and occurrence results

| State | Owner and lifetime | Mutation, reads and invalidation |
|---|---|---|
| Direct descriptor image | One graph node, including structural nodes. IDs are local to that source. | The Document writer validates group, value and capability, then installs the prepared immutable image and component revision. A local channel publishes after journalling. Undo restores the original image. |
| Placement overrides | One Workspace placement and the Workspace writer's history | A change addresses its placement slot, uses the Workspace checkpoint and wakes that placement's subscribers. The shell's wire representation retains opaque fields. |
| Effective groups and provenance | One mounted occurrence or one explicit headless query | The reader combines applicable sources in precedence order. The mount owns dependency subscriptions and effect releases. A text splice does not invalidate direct descriptors. |
| Saved parent contributions | An immutable derived index edition | The builder resolves owned parent relationships while it has the saved file. A reader fetches direct and derived values by source identity. The indexed edition also pins the text and Standoff postings used by a retrieved fragment. |

Inspect `prepareBlockPropertyChange` to distinguish refusal, identity-preserving replacement and a genuine no-op. After `commitComponentEdit`, stop in the Block observer to inspect the installed revision and checkpoint before owner delivery. For a detached result, inspect the descriptor row and its provenance before any DOM effect is installed. [Authoring](../chrysalis-i/core/block-properties.ts) · [Resolution](../chrysalis-i/core/block-property-resolution.ts) · [Saved projection](../chrysalis-i/application/saved-block-properties.mts)

## I5-C · native text run projection

A reader or editor needs one shaped native passage even where several independently removable descriptors overlap. The occurrence maps Block-local UTF-16 gaps to the native Text and its node-relative offset. The same operation serves selection, copy/cut, mounted geometry and legacy highlights. A detached result uses its retrieved interval's local origin. The Document writer's scalar offsets and lexical storage pages remain authoritative for edits. Style intersections follow a different partition in each occurrence. [Run projection](../chrysalis-i/html/text-projection.ts) · [Ordered directory](../chrysalis-i/html/run-directory.ts)

| State | Owner and lifetime | Coherence and cost |
|---|---|---|
| Native Text, optional inline wrapper and active style keys | The occurrence owns nodes for its current passage. Equal-looking descriptors keep distinct keys. | Splitting and merging affect intersecting runs. With coincident styles, withdrawing one descriptor leaves the other active. The smaller side moves on merge to preserve the larger surviving node and its attached ranges. |
| Ordered run tree and node lookup | Each run holds its committed UTF-16 width and its subtree's sum. Native nodes map back to their run. | A splay tree maintains order and prefix sums with amortised logarithmic access. A one-run occurrence edits its original Text directly. Typing inside a styled run updates that Text and its directory path. A disjoint suffix needs no offset rewrite. |
| Reverse coverage and repair intervals | The occurrence indexes each installed style key's covered runs and gathers the affected UTF-16 intervals during a DOM change. | Withdrawal follows that key's members. The shared publication channel sends separate notices for disjoint damage after the new shape is coherent. Native highlights can repair their local endpoints without inspecting unrelated intervals. |
| Provisional IME shapes | The native browser owns its composition draft. The occurrence retains the canonical run widths and defers pending style operations by key. | Exact geometry suspends while the draft is active. Commit, cancellation or a concurrent owner edit rebuilds canonical native boundaries before resuming observation. Whole-passage restoration is confined to native recovery. |

The deterministic replay checks 350 mixed style changes and replacements against the writer's range policy. Chrome separately exercises genuinely native IME commit, backward selection, copy, cut and Undo over crossing bold and italic runs. The locality witness compares actual subtree mutation records with zero and 240 remote styles and checks two separated repair intervals after moving one descriptor. [Deterministic tests](../chrysalis-i/test/text-run-projection.test.mjs) · [Native journey](../chrysalis-i/test/styled-native-browser.mjs)

## I5-C · deferred presentation reactions

**AS-IS at 9a498646.** The current sharing boundary is a Window within one view registry. Two independent registries in that Window can schedule two drains. The following queue and scope guarantees apply within each coordinator. An injectable host-owned environment and component-wide retirement are proposed for review. [Two-registry probe](../verification/computational-coherence/probes.md) · [Proposed ownership and lifetimes](computational-coherence.md)

Each registry-local rendering environment owns one Frame Coordinator, at most one pending clock handle and three phase queues. Each mounted occurrence holds a root scope. An independent subscriber allocates a child scope for the lifetime of its binding. The subscriber retains its own damaged spans or invalid resources. Each pending entry identifies a callback by scope, phase and object identity. A repeated offer replaces that callback while leaving accumulated damage with the subscriber. Published writer state is already authoritative by the time a subscriber submits a reaction. [Implementation](../chrysalis-i/html/frame-coordinator.ts) · [Scoped publication](../chrysalis-i/shared/publication.ts)

One eligible callback set is captured at the beginning of each phase. Layout changes precede geometry reads, which precede paint. An offer into a later phase can join the current cadence. Offers into the active or earlier phase wait for the next cadence. A replaced or retired entry in a captured set loses eligibility immediately. The idle synchronous exception consumes only the requested pending layout key before exact geometry reconciliation. The environment keeps at most one current clock request and cancels it when the last pending entry retires. A generation check ignores a stale host delivery.

A scope owns its live children and pending keys. Failure or disposal closes its descendants and unlinks its pending work. A throwing diagnostic cannot interrupt sibling scopes. Enqueuing and withdrawing a key operate on indexed local entries. Frame execution follows captured eligible work. Subtree disposal visits the retiring scopes and their pending entries. The deterministic qualification checks this lifetime and contrasts 32 independently coalesced native requests with one shared request for equivalent work. Scheduler counts describe callback activity. Native geometry reads and browser layout require separate observations. [Scheduler qualification](../chrysalis-i/test/frame-coordinator.test.mjs)

## Final Chrysalis · DS02 demand directory, joined images and observation

| State and writer | Borrowers and validity | Release and work |
|---|---|---|
| Host environment maps each Window weakly to one coordinator | Independent registries inspect and acquire through the same capability. Root and child scopes have private keys and cleanup registrations. | Lazy clock creation. Subtree revocation cancels captured keys before invoking external cleanup. |
| Occurrence demand directory indexes end buckets and reference counts for projected UTF-16 gap pairs | One physical image can serve private raw leases and registered strokes. Only strokes claim lanes. The mount owns the native transform and reflow boundary. | Update transfers one reference. Final departure releases the image. A known prefix incurs a binary lookup followed by affected suffix traversal. |
| Segment binding retains a joined source image and demand generation | Header-only damage fences its members immediately. Source revision records when a join was established. Unrelated revisions can retain a proven image. A raw numeric lease instead requires an explicit repin on source change. | Measure publishes after installation. Paint checks current eligibility. A pending explicit observer can recover equal boxes without a provider redraw. |
| One Channel and sequence per occurrence, one seen cursor per observing component | Cold reset enumerates mounted drawing rows. Delta carries changed rows and retired IDs. Multiple nested pending changes collapse into a fresh reset. | Withdrawal and failure revoke the component subscription. Disposal clears mount rows. Hot publication visits changed IDs and actual subscribers. |

[Shared directory](../chrysalis-i/html/range-demand-directory.ts) · [Owner and subscription boundaries](computational-coherence.md) · [Independent traces](../verification/final-chrysalis/legibility.md)

## Emergence I-A · filesystem residency and publication

The host owns separate indices for roots, selection tokens, external drafts and destination reservations. One Cabinet resolver owns resident slots by ordinary file key and a second index by semantic owner. A switch changes the host’s active pointer. An accepted save retains its original slot and storage token. Private receipts on disk contain only the destination key, its expected digest and staged asset keys/digests. On recovery, byte equality verifies a completed publication and inode equality identifies which unpublished links can be removed. No typing callback reads these indices or the filesystem. [Ownership and failure breakpoints](../verification/emergence-ia/report.md) · [Bounded work and independent review](../verification/emergence-ia/qualification.md)

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Passport](../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Publication](../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Registration](../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
