---
id: GRAPH-PRESENTATION
model: TO-BE
status: proposed-for-review
entities: [OCC, REF, SPROJECTION, SVIEWER]
witnesses: [W39, W47]
verification: [GCV01, GCV02]
---
# Shared graph presentation

**Design question.** A scholar draws a line between two cards. In Dialectic this might compose a reply. In a MutaQL editor it might add a traversal to a question. In a reading board it might be a curator's visual annotation. The renderer has enough information to show a line and ask what action is intended. The domain owns the meaning, validation and write.

### The boundary of reuse

| Responsibility | Shared presentation capability | Owner of meaning or durable state |
|---|---|---|
| Choose a projection | Request a bounded neighbourhood or result, an optional focus, visible relation kinds and a continuation. Expose missing, filtered or truncated coverage. | The domain selects admissible records, relationship types, grain and visibility. Native records, MutaQL expressions and Dossier memberships keep their own representations. |
| Present nodes and edges | Render selectable marks with labels, direction, accessible descriptions, stable target references and distinct selection keys. Offer pan, zoom, fit, search, focus, expand and an equivalent list. A selected contribution may open a composite Block in a separate reader. | The projection supplies references and domain roles; one object can have multiple occurrences. A grouped mark can represent several records and must disclose its contributors. Parallel edges, self-links and repeated stops must remain distinguishable when meaningful. |
| Author through the graph | Offer the actions declared for this selection and intent. For a new connection, solicit kind and direction, show endpoints and evidence, and submit the command. Refresh affected marks after acceptance; retain the draft on conflict. | The owning DCP, semantic, query, composition, Proposition or Trail operation validates current scope, type, revisions and permissions. An editing gesture by itself changes no authoritative record. |
| Automatic layout | Compute readable positions for the included marks. Indicate the layout basis where it conveys time, hierarchy or rank. Keep manual pins where possible. | Layout coordinates are derived unless explicitly adopted. Relative distance has no scholarly significance without a declared mapping. Automatic rearrangement does not reorder a conversation ledger, query or Trail. |
| Personal manual layout | Drag or pin a node, fold a cluster, change zoom or hide a relation. Restore by projection and occurrence; release offscreen presentation state when possible. | Personal preferences can be retained locally. They do not alter shared layout, domain order or the other reader's view. |
| Authored arrangement | Offer an explicit save/publish action, caption, reading order, legend and revision. Reopen it in a compatible host, with a list fallback. | A Dossier, Scroll Space or other declared composition owns its placements. Preserve missing targets and conflicts. A curator's labelled juxtaposition is attributable; promoting it to a scholarly relationship requires a separate semantic action. |

**[AS-IS witness W47](../archaeology/witnesses.md#w47).** Dialectic's semantic inspector already accepts separate node and edge identities. It draws relation labels as selectable marks, maps temporary renderer tokens back to identities, limits displayed nodes and edges, and releases the diagram when inactive. Its input concerns semantic relationships. It does not establish a contribution graph or a generic graph writer. The Atlas viewer independently derives a focused document citation neighbourhood and keeps dragged coordinates for that focus. These two consumers justify testing common presentation behaviour without prescribing Mermaid, Cytoscape or a canvas engine for Mutable. [SemanticGraph and semanticGraph](../../src/features/dialectic/semantic-graph.tsx#L6-L30) · [Atlas neighbourhood](../../atlas-viewer/src/Network.jsx#L73) · [Observed Atlas graph](../atlas/dossier/atlas-witness.md#relationships)

### Different meanings behind similar gestures

| Domain | What a node or edge represents | What accepting an edit would change |
|---|---|---|
| Dialectic / DCP | A contribution, selected child Block, passage or target. Distinguish reply, reference, supplied context and proposed effect. | Compose or admit an attributed contribution, add a supported reference or submit a proposal to its owner. “Replies to” alone does not assert disagreement. [Collaborative record](dialectic-collaboration.md) |
| CARDex | An Entity, a Claim with role-bearing participants and qualifiers, or an identified directed Relationship. Two role incidences can point to one Entity. | A semantic command addresses the particular Claim child or edge and validates its parent/target. Collapsing a Claim into a line requires an explicit, inspectable projection. [Workbench](cardex-workbench.md#matrix) |
| Dossier | A curated membership, placement, selected query result or annotated arrangement. | Pinning an item creates a membership; saving a layout revises the declared composition. Editing a source Claim crosses to its authority. [Dossier](dossier.md) |
| Graphical MutaQL authoring | Variables, constraints, traversals, parameters and result bindings in a serialisable question. Result nodes belong to a separate evaluation. | Connecting a variable to a role changes a query draft. Save revises the definition; evaluation reads the authorised corpus. The gesture creates no corresponding data edge. [Instrument bindings](../atlas/dossier/instruments.md) |
| Thesis | A Proposition, source passage, evidence or explicitly supported argumentative relation. A quoted selection has its own coordinate and source proof. | Revise a Proposition through its owner; offer an argumentative link only when a domain operation supports it. Preserve distinct contrary readings. [SourcePassage and Proposition draft](../../src/features/thesis/model.ts) |
| Trails / Waypoints | Stop occurrences in an ordered Trail, their Waypoint targets and jottings between stops. One target can be visited twice. | Move the identified stop through the Trail's reorder operation. Moving a mark on a personal map leaves stop order intact. [Trail model](../../src/features/scrollspace/research/model.ts#L11-L29) |

### Initial presentation and release test

A bounded graph plus a list and inspector is sufficient to try the contract. Show a contribution summary until its reader is opened. Present a clearly labelled relation list when layout becomes crowded or a graphical capability is unavailable. Defer canvas tiling, elaborate transitions and animated traversal until a measured workflow needs them. An optional infinite canvas is appropriate when users need more room to arrange material; opening a dialogue should require neither an unbounded traversal nor a mounted editor for every node.

**GCV01 · Same gesture, different authority.** Connect two marks while composing a reply, editing a query and arranging a Dossier. Inspect the proposed operation before acceptance and the receipt afterwards. Verify that each owner changes only the identified record. Repeat with a stale endpoint, a duplicated display label and two parallel edges; ambiguity must remain visible.

**GCV02 · Change the layout, then leave.** Apply automatic layout, drag a node privately and publish a separate arrangement. Open the same resources through a second host and compare default, personal and authored views. Reload with a missing target. Check semantic revisions, authored layout revision, focus and fallback. With the graph hidden, grow unrelated workspace content and count graph queries, layout passes and mounted child editors during typing. The prerequisite is bounded active work; a benchmark has yet to establish a latency budget. [Existing locality constraints](../constitution/engineering-requirements.md)

## Glossary

- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Edge / Layer](../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Projection](../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
