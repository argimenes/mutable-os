---
id: DOSSIER-RESOURCE
model: TO-BE
status: proposed-for-review
entities:
  - {id: DOSSIER, kind: resource, authority: local-resource-owner, identity: scoped-resource-id}
  - {id: DNAV, kind: authored-entry, authority: dossier-revision, identity: entry-id-within-dossier}
  - {id: DINSTR, kind: authored-binding, authority: owning-composition, identity: placement-within-composition}
relationships:
  - {id: DR01, from: DOSSIER, role: owns-entry, to: DNAV, entries_per_dossier: "0..*", owners_per_entry: "1"}
  - {id: DR02, from: DNAV, role: addresses, to: REF, targets_per_entry: "0..1", entries_per_target: "0..*"}
  - {id: DR03, from: DOSSIER, role: owns-root-placement, to: PLACE, placements_per_dossier: "0..*", owners_per_placement: "1"}
  - {id: DR04, from: DINSTR, role: binds, to: SQUERY, queries_per_query_binding: "1", bindings_per_query: "0..*"}
  - {id: DR05, from: OCC, role: presents, to: DOSSIER, dossiers_per_dossier_occurrence: "1", occurrences_per_dossier: "0..*"}
operations:
  - {id: DO01, intent: revise-composition, owner: DOSSIER, requires: expected-revision}
  - {id: DO02, intent: curate-entry, owner: DOSSIER, requires: entry-and-parent-scope}
  - {id: DO03, intent: capture-result, owner: local-resource-owner, requires: evaluated-result-and-provenance}
witnesses: [W27, W29, W37, W39, W41, W42]
decisions: [ADR-002, ADR-003, ADR-004, ADR-005]
verification: [DV01, DV02, DV03, DV04, DV07]
---
# Dossier as an authorable research environment

**Architectural proposal for review.** A Dossier gives an investigation a continuing identity. Its curator can organise sources, compose pages, pose questions and choose how another person first encounters the material. One useful boundary is the difference between dragging a card while comparing evidence and deliberately saving that arrangement as the opening view. Both actions need a placement. Only the second revises what other readers receive. [Observed reading board](../atlas/dossier/atlas-witness.md#board) · [Material Grammar](material-grammar.md)

### What the resource owns

**Selected composite exports.** A Dossier can expose “open cited passage” from an entry and “show passages behind this count” by composing query evaluation with verified resolution. Declare the required roles, result grain, target owner, permission and fallback. A nested Dossier can consume these exports under the same contract. Editing the Dossier authorises its own binding or placement changes. A cited manuscript correction, Claim promotion or destructive child operation requires its own owner and compatible authority. A failed dependency leaves a visible reason and a recoverable authored binding. This narrows the previous composition hypothesis. [Composite closure decision](../decisions/register.md#ext-rev-02) · [Instrument exercise](../atlas/extension-first-exercises.md#e06)

| Role | Identity, authority and lifetime | Observable consequence |
|---|---|---|
| DOSSIER · durable research resource | Scoped ID, revision, title, curator provenance, owned composition, navigation, declared entry points and authored presentation preferences. Empty is valid. An optional subject REF can point to an artwork, person or question. | Rename the Dossier or change its default route and a citation to the Dossier still resolves. Several Dossiers can take different positions on one subject. |
| Placement and membership · PLACE | An independently editable use has a local identity, owning composition, order or coordinates, optional label and an explicit containment or reference policy. A slot may own a local Block or refer elsewhere. | Two placements can show the same letter under “Correspondence” and “Evidence”. Remove one and the other use and source survive. Removing owned material instead requires dependency inspection and the owner's recovery rules. |
| Navigation · DNAV | One authored entry belongs to one navigation structure in the Dossier revision. It has a stable entry ID, zero or one parent in that structure, order, optional local label, and at most one target. A group may have children and no target. | Reparent, relabel and reorder a route without moving files. A query-backed group binds an instrument. Transient result rows acquire durable membership only by explicit curation. |
| Instrument · DINSTR | A placement binds a question or resource to parameters, scope, preferred projection and evidence policy. The binding belongs to the composition. Independent query definitions, snapshots or reusable templates can carry resource identities. | Reuse the same question in two Dossiers with different subjects. Changing a local parameter changes the evaluation. Revising the shared question requires its owner's operation. |
| Layout | Authored grid, sequence, tab set or Space reference can supply a reading order and a fallback. Per-host geometry, active tab, dragged graph node or temporary comparison belongs to the occurrence until explicitly adopted. | A narrow host can render the same authored order as a list. Publishing a layout is a reviewable composition edit. |
| Occurrence · OCC / HOST | A live occurrence refers to one Dossier, and to its host, selected route and source-version policy. Any number of occurrences can read one revision. Each owns its focus, scroll, transient filters, requests and release obligations. | Closing a Flint occurrence releases its presentation. A second occurrence in Scroll remains usable. |
| Specialist application · APP / APPSESSION | Provides deep composition, template, comparison and publication workflows. Requests admission and accepted operations from existing local owners. | A Dossier may be identified, opened read-only or exported with the specialist application closed. No independent coordinator is implied by DNAV or DINSTR. |

**TO-BE class model.** Filled diamonds indicate ownership of *entries or placements*. The target at the end of a reference retains its own owner. Each child entry has at most one parent per authored tree. A single reference may be used repeatedly. A query instrument has one definition per binding; combining queries calls for an explicitly composed definition.

```mermaid
classDiagram
 class DOSSIER
 class DNAV
 class PLACE
 class REF
 class BLOCK
 class DINSTR
 class SQUERY
 class OCC
 class HOST
 DOSSIER "1" *-- "0..*" DNAV : DR01 owns entry
 DNAV "0..*" --> "0..1" REF : DR02 addresses
 DOSSIER "1" *-- "0..*" PLACE : DR03 roots
 PLACE --> BLOCK : local content
 PLACE --> REF : external target
 PLACE --> DINSTR : instrument configuration
 DINSTR "0..*" --> "1" SQUERY : DR04 binds query
 OCC "0..*" --> "1" DOSSIER : DR05 presents
 HOST --> OCC : admits and releases
```

The three lines from PLACE describe possible roles. A reference to an external Document does not transfer its Blocks. If one page is deliberately converted from owned content to an external Document, record the new binding, map affected local anchors and check incoming references before committing. The same distinction applies when a curator nests a second Dossier. A referenced child can outlive either parent and have readers elsewhere. [Identity and representation](../ontology/identity-lifecycle.md) · [Reference proof](resource-addressability.md)

### Lifecycle, persistence and Mutability

| Operation | What changes | Persistence, failure and recovery |
|---|---|---|
| Create, compose, save | Allocate Dossier identity; add owned prose, memberships and navigation. DO01 validates the affected placements and expected Dossier revision. DO02 checks parent, order and local cycle constraints. | Draft edits remain with the owning session until committed. Proposed manual Save persists the Dossier's authored state. Existing manual Document Save remains scoped to the opened Document. An error preserves the dirty draft and previous durable revision. |
| Open, follow, suspend, release | Resolve identity and revision, admit a host, mount only visible content. Optional instruments acquire their inputs on use. | A new occurrence can reconstruct from saved content. A missing projection produces its labelled fallback. On last release cancel outstanding reads and release subscriptions; ignore a late completion for the old occurrence. |
| Rename, reorder, relayout, add a collection or change template-derived content | Dossier ID continues through changes of scale and expression. Stable placement/entry IDs survive an ordinary reorder. Proposal provenance records derivation. | New revision records the accepted edit. A stale parallel edit must be rebased or reviewed. Keep local reading position separately from the published default. |
| Curate, remove, copy, fork | Unlink a particular membership; deliberately clone owned content or fork an entire Dossier with a new ID. Shared targets retain identities under a verified scope. | Preview affected routes, remap owned IDs and preserve origin. A missing external target leaves an identifiable reference. Retire/restore preserves origin where policy allows; permanent purge and cross-vault redirects remain open. |
| Capture, share, reopen | DO03 freezes a known result and its bound scope. A publication can pin revisions, include allowed source material and declare omissions. | A recipient lacking providers can read included prose, evidence and snapshots. Re-evaluation creates a new result. Reconstruction cannot recover omitted or undisclosed material. [Exchange](workspace-exchange.md) |

```mermaid
stateDiagram-v2
 [*] --> Draft
 Draft --> Saved: explicit Save succeeds
 Draft --> Draft: validation or write fails
 Saved --> Draft: curator revises
 Saved --> Retired: accepted retirement
 Retired --> Saved: authorised restoration
 state "Separate occurrence" as Mount {
 [*] --> Reading
 Reading --> Suspended: host hides presentation
 Suspended --> Reading: reacquire live inputs
 Reading --> Released: close
 Suspended --> Released: close
 }
```

The resource states describe a continuing authoring identity. The occurrence states apply independently to each open view. A saved Dossier can therefore have a dirty draft in one host, a pinned historical presentation in a second and zero running queries. A revision comparison must identify which state a reader sees. [Resource/session independence](desktop-runtime.md#hosts)

### Where each existing capability belongs

| Interface or resource | Boundary with Dossier |
|---|---|
| Dossier application / Flint / Scroll | The specialist app edits structure and reusable instruments. Flint can admit an intrinsic Dossier occurrence, an overview or a reference with an open action. Scroll can place multiple occurrences on a Space with independent geometry. Each host reports supported reading and editing operations. The richer application can open at the same scoped route. These hosting contracts are proposed. |
| CARDex / Scry / Pivot / Gloss | CARDex owns semantic workbench workflows; validated semantic operations belong to their local authority. Scry discovers records or binds source wording, Pivot inspects in passage context, and Gloss records local interpretation. Dossier may cite their products or initiate the corresponding operation with source proof. A Dossier caption cannot rename an Entity or turn a Gloss into a canonical Claim. |
| Dialectic / Thesis / Folio | Dialectic can propose a research question or arrangement. Thesis authors Propositions that a curator may reference. Folio supplies the publication, Spread and Leaf behaviours relevant to reading a source. Hosting a source spread does not give the Dossier ownership of its publication sequence. |
| Cavern / Trails and Waypoints | Cavern binds the local workspace and available authorities. A Trail owns ordered stops and jottings; a Waypoint identifies a stop target. Dossier can publish several routes over shared material and retain which route supplied Return. A vault switch requires re-resolution. |
| MutaQL / semantic viewers / Material Grammar | MutaQL describes the question. A compatible provider evaluates it. A viewer exposes a result and a route back to evidence. Material Grammar supplies meaningful placement, ordering and exposure. The Dossier curates the binding and its interpretation. [Instruments](../atlas/dossier/instruments.md) · [Decomposition](../atlas/dossier/decomposition.md) |

### Progressive magnification

Begin with one painting, one catalogue reference and a note. Add letters, contested attributions, an evidence table and two navigation routes under the same Dossier identity. Later, give branches their own curators or link independent sub-Dossiers, add shared instruments and expose a project overview. Size alone requires no migration. A *fork* becomes meaningful when the scholar wants a separately attributable investigation, revision history or authority. A separate Research Project resource would need a demonstrated invariant that DOSSIER, composition and scoped authority cannot express. [Three worked compositions](../atlas/dossier/compositions.md) · [Verification cases](../verification/dossier-scenarios.md)

### A composition through three representations

```mermaid
flowchart LR
 D["DOSSIER · ceiling study"] -->|owns entry by motif| N["DNAV · patronage"]
 D -->|owns entry by source| M["DNAV · correspondence"]
 N -->|cites passage| L["REF · letter, scoped ID and version"]
 M -->|opens document| L2["REF · same letter, document scope"]
 L --> S["DOC · letter"]
 L2 --> S
 D -->|curates| I["DINSTR · attested dates"]
 I --> Q["SQUERY · date and evidence"]
 Q --> R["SRESULT · bound evaluation"]
 R --> T["Timeline occurrence"]
 R --> V["Evidence table occurrence"]
```

The two references above can have different addresses within one Document. The Dossier can retain both routes while the timeline is suspended and the table remains open. If the letter moves, the resolver must still establish the scoped resource and version behind the passage. If a new reading changes the date, only a new evaluation can report the revised result. [Capture and rerun case](../verification/dossier-scenarios.md#dv04)

## Glossary

- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Authored publication](../ontology/glossary.md#term-folio-publication) — An authored work or edition read through Folio.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Occurrence](../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
