# Who renders a Spread inside Flint?

A publication can prefer Folio's reading workflow and still open in Flint. The canonical Document owns authored composition. Its Blocks define intrinsic content, behaviour and presentation. A host accommodates an occurrence with available capabilities. Application tools choose what extra work the reader can do there. These are human-approved boundaries. Compatibility discovery and detailed packaging remain open. [ADR-002](../decisions/register.md#adr-002) · [ADR-003](../decisions/register.md#adr-003)

<a id="observed"></a>
### Map II.12 · Two entry points in today's Mutable

**AS-IS · structural / extensibility · L1–L4.** The general Block registration and specialist app launch are separately gated. A type can be known while a passive presentation is unavailable. The whole-product combination of all flags and hosts was not exercised in this investigation. [Core registration](../archaeology/reference-anchors/INDEX.md#a44) · [Outlet](../archaeology/reference-anchors/INDEX.md#a46) · [App entry](../archaeology/reference-anchors/INDEX.md#a47)

```mermaid
flowchart TD
    DOC["DOC · native document"] --> Outlet["BlockOutlet resolves type"]
    Outlet --> Spread["BLOCK · SpreadPresentation"]
    Spread --> Pair["SpreadBlockView and Leaf occupants"]
    Spread --> Continuous["Designated continuous Leaf"]
    APP["APP · Folio launch"] --> Frame["Folio reader frame"]
    Pair --> Gateway["LeafGateway · compatible endpoints"]
```

The Spread validates one owned verso and one owned recto Leaf. Its view handles collapse, ratio preview, structural changes and endpoint registration. It can display the designated continuous Leaf. Folio registers a reader iframe, window input and close guard separately. Core registration of the publication and original-source occupant views uses the same folioSemanticReading flag that controls app activation. The Spread's own flag is independent. This distinction matters if the requirement is to display an entire embedded publication, including both occupant types. The common outlet still resolves a broad editor context, imports specific material features and checks a passive capability. This is evidence for reusable rendering and for residual coupling. It establishes neither universal passive support nor full editing parity across hosts. [Spread view](../archaeology/reference-anchors/INDEX.md#a45) · [Invariant](../archaeology/reference-anchors/INDEX.md#a55)

<a id="host-contract"></a>
### Map II.13 · One Block hosted in two environments

**TO-BE hypothesis · interactional / presentational · L2–L4.** Two encounters with the same authored Spread, showing which participant supplies each capability. Width, typography, detail and available actions can vary. Negotiation could be explicit or implicit in a typed host call. [Application admission evidence](../archaeology/reference-anchors/INDEX.md#a54) · [Leaf adapter](../archaeology/reference-anchors/INDEX.md#a45)

```mermaid
sequenceDiagram
    participant F as Flint HOST
    participant B as Spread BLOCK
    participant P as Folio HOST
    F->>B: Present in available slot
    B-->>F: Leaf roles, order and compatible interaction
    F->>B: Request intrinsic resize if writable
    B-->>F: Validated change or explicit unavailability
    P->>B: Present same resource at reader dimensions
    B-->>P: Leaf presentations and available endpoints
    P->>B: Coordinate specialist reading via supported endpoint
    B-->>P: Position or unsupported result
```

**Faithfulness witness.** A narrow host can stack Leaves or offer a continuous reading presentation if it preserves authored order, access to required content and meaningful labels. It must identify omissions when the requested comparative reading cannot be delivered. Pixel widths are contextual. Losing the verso/recto relationship, flattening an editable source into authored replacement text, or pretending both Leaves support page navigation would change intrinsic meaning. These are proposed acceptance examples.

<a id="dependencies"></a>
### Map II.14 · Dependencies of a sovereign Block

**TO-BE hypothesis · structural / operational · L2–L4.** Arrows name needs; they do not introduce a universal service object. A read-only host need not supply editing authority. Which contracts can stay local is open. [Narrow capability example](../archaeology/reference-anchors/INDEX.md#a36) · [Registry fallback](../archaeology/reference-anchors/INDEX.md#a46)

```mermaid
flowchart TD
    HOST["HOST · context and capability scope"] --> BLOCK["BLOCK · intrinsic presentation and behaviour"]
    APP["APP · specialist workflow"] -->|requests supported actions| BLOCK
    BLOCK -->|read logical content| VIEW["VIEW · projection"]
    BLOCK -->|submit authorised edit| TX["TX · validation and history"]
    BLOCK -->|optional local drawing| GEOM["GEOM · geometry and primitives"]
    BLOCK -->|when interaction requires| INPUT["INPUT · focus and routing"]
    BLOCK -->|scoped resolution when needed| SEM["SEM · knowledge access"]
    TX -->|marks owner dirty| DOC["DOC · explicit Save via STORE"]
```

### Capability study

**Revision for first-party construction.** A type binding selects an implementation for a host. A native text family additionally needs headless decode/encode agreement, admission for its intended text operations and a safe rule for split or join. Inherit the existing text editor only for qualified representations and operations. A generic container with editable children remains a separate, cheaper solution for a verse group. Qualification must include reopen with the specialist view removed. [Native family decision](../decisions/register.md#ext-rev-01) · [Construction exercise](../atlas/extension-first-exercises.md#e01)

**TO-BE analytical levels.** Presentation preserves intrinsic meaning, interaction enables use of the rendered object, editing changes authored content through the correct authority, and specialised workflow adds domain tools. These are four questions per operation. They do not require a runtime enumeration or a staircase of privileges.

| Block or observed analogue | Content owner and presentation | Intrinsic interaction and editing | Host and shared dependencies | Specialist workflow and missing-capability response |
|---|---|---|---|---|
| Text Block | Resource owns text, inline objects and properties. Block supplies appropriate native/read-only presentation. | Select, follow annotation, insert/delete and author supported properties. Each edit requires a current target. | Readable text and annotation contracts; editing adds selection, IME, TX and local GEOM. | Flint's reference instruments and Explorer may be absent. Read-only hosted text still exposes available semantics. [Text map](../atlas/microarchitecture/text.md) |
| Spread | Spread owns two Leaf roles and arrangement; occupants may refer to other resources. Spread and occupant renderers compose. | Reveal Leaf, change ratio, swap, remember collapsed defaults under correct authority. | Host slot, Leaf outlets, optional navigation adapters and structural TX. | Folio can coordinate source/publication reading. If an endpoint lacks a capability, keep eligible Leaves usable and indicate unavailable coordination. [A45](../archaeology/reference-anchors/INDEX.md#a45) |
| SVG Text / Quill analogue | Source text and authored composition geometry have owners. SVG maps glyphs and effects in context. The analogue is a presentation with compositionKey; a new wire type is unapproved. | Hit test, select, supported text editing and shape-specific manipulation. | Font/layout metrics, geometry transform, input sink, permission, text command and TX. | Quill's path/layer studio adds tooling. On unsupported script or IME direct author to native editing; preserve text and selection where valid. [A48](../archaeology/reference-anchors/INDEX.md#a48) |
| CodeMirror | Source Block owns text and properties. Controller supplies syntax and annotation projection per SDK view. | Local selection, navigation, permitted source edits; stale composition can be cancelled. | Mounted input ownership, revision-aware conversion, canonical TX, optional language support. | Language tooling can vary. Offer readable source if editor unavailable; report unsupported imported text needing explicit normalisation. [A43](../archaeology/reference-anchors/INDEX.md#a43) |
| Portal / hosted target | Definition owner stores target; arrangement owner stores panel placement; source owns target material. | Resolve, reveal, display bounded passage. Edit only through the source's authority if admitted. | Scoped resource lookup, target generation, nested rendering, local geometry and focus. | Scroll or Flint tools manage arrangement and libraries. Missing, ambiguous or deleted source keeps target descriptor and diagnostic. [A51](../archaeology/reference-anchors/INDEX.md#a51) |
| Reversible Block | Composed faces belong to one authored surface. Face renderer retains occurrence-local active face and focus memory. | Turn and reveal faces, preserve focus/selection where still valid; structural changes require authoring capability. | Face outlets, local focus/mount lifecycle and TX when changing authored material. | Material inspectors may add information. Passive or unsupported contexts should expose available side/content and offer source access. [Reversible renderer](../../src/rendering/reversible-surface.tsx) |
| Ghost / retired passage | Ghost relation owns retained text, clipped properties and provenance. Source can own a point referring to it. | Inspect retired material, attach/detach or restore by an explicit authorised operation. | Same-Document resolution, boundary validation and atomic structural TX. | A drawer can organise retired material. A passive preview cannot restore into an ambiguous destination. [Ghost operations](../archaeology/reference-anchors/INDEX.md#a23) |

**TRANSITION.** Reuse direct, typed capabilities where existing callers share the same invariant. Test an embedded Spread with the Folio application absent, and a specialist command with a Leaf adapter absent. Distinguish unavailable type, missing asset, permission denial and unsupported interaction. A fallback should preserve source data and offer an actionable outcome. Existing import of a broad editor or a type-specific exception in a common outlet is a candidate for scrutiny, rather than proof that every dependency requires an interface. [Capability review question](../progress/open-questions.md#q10)

### Who admits a placement?

The proposed Block composition contract gives the receiver and the participant independent declarations. A Spread requires two different Leaf sides. A Leaf may accept ordinary content and still require a Spread as its sole structural owner. Moving a Leaf therefore needs the proposed final state of both enclosing Spreads. A marginal note can instead share a non-owning association with a passage in another resource. Each owner checks only changes to facts it owns and the dependencies required by its invariant. A composite may forward selected operations on a participant under the participant’s authority. [Source witnesses and proposed admission](relational-contracts.md) · [Composite export decision](../decisions/register.md#ext-rev-02)

## Glossary

- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Authored publication](../ontology/glossary.md#term-folio-publication) — An authored work or edition read through Folio.
- [Ghost](../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
