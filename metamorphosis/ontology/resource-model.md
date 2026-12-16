# Resource, occurrence and representation

**TO-BE · working ontology, L1–L4.** Follow one paragraph from a saved Document to a second placement and a read-only result. Cardinalities below describe the named relation within one context. They imply neither table layout nor object allocation. The [decision register](../decisions/register.md) identifies which claims have human approval.

<a id="containment"></a>
### What is contained, and what is only referenced?

**Map II.1 · structural / informational.** A Document is a Resource. A Block can be addressed as a logical resource through its owner. Independent file status for every Block is unnecessary. The diagram covers authored placements with a single intended target, including currently unresolved references. The owner of canonical working state and the scope of durable Block IDs remain open. [Record evidence](../archaeology/reference-anchors/INDEX.md#a06) · [Ownership lookup](../archaeology/reference-anchors/INDEX.md#a37)

```mermaid
classDiagram
    RESOURCE <|-- DOC : resource kind
    DOC "1" --> "0..*" PLACE : contains placements across its structure
    PLACE "0..*" --> "1" BLOCK : names intended target
    BLOCK "1" --> "0..*" PROP : carries local annotation segments
    PROP "0..*" --> "0..1" ENTITY : may mention one entity
```

A placement can own its target or reference an externally owned Block. A definition table and a resource-bank registration have different retention duties. An unavailable target descriptor still has meaning even with zero resolved runtime objects. Multiple placement paths can reach the same Block. A Document may itself be embedded through a resource reference. [Document and semantic relationships](../atlas/macroarchitecture/objects.md)

<a id="representations"></a>
### How many things are present when a paragraph is shown twice?

**Map II.2 · structural / presentational.** Scope is a single-source Block occurrence at one instant. A projection can cover many occurrences, and a retained one can be offscreen. Each Cell is a member of one materialised stream in the logical model. Separate occurrences can choose different structures. Optional physical sharing has no portable meaning. [Observed projection](../archaeology/reference-anchors/INDEX.md#a08) · [Address lookup](../archaeology/reference-anchors/INDEX.md#a40) · [Hosting implications](../specifications/block-sovereignty.md)

```mermaid
classDiagram
    BLOCK "1" <-- "0..*" OCC : manifests
    VIEW "1" --> "0..*" OCC : projects occurrences
    HOST --> VIEW : accommodates current presentation
    OCC --> MATERIAL : may use a text materialisation
    MATERIAL "1" --> "0..*" CELL : addresses character instances
    OCC --> GEOM : may derive local layout
```

**Placement** answers “where was this authored connection made?” **Occurrence** answers “which appearance or editable target did the user act on?” **Projection** answers “which representation and fidelity are being offered?” **Host** answers “who provides a slot, input scope and capabilities?” Two views of one placement prove the first two can differ. Two widths of one projection can yield different geometry. The same retained view transferred to a replacement host shows why host and view differ. Use **view** as the ordinary name for a concrete projection/presentation here. Phase I's **VIEW** remains the projection-family ID, with **OCC** naming the occurrence role. A simple host can implement several roles together. Search results without authored placements and inactive projections without live DOM are useful counterexamples to mandatory one-to-one mappings.

### Ontology passports

These are conceptual ownership and lifetime contracts. “Owner” identifies who controls a fact or its lifecycle. The choice of a runtime manager for that fact remains open. Each example is paired with a counterexample.

| Concept | Identity, owner and cardinality | Lifetime, mutability and persistence | Operation, example and counterexample | Evidence / unresolved boundary |
|---|---|---|---|---|
| RESOURCE · identifiable object of interest | Scoped durable target when references outlive a session. Storage authority depends on resource kind. | Can be loaded zero or many times. Rename, version, resolve or retire independently of views. | Reopen a Document at a verified new location. A path alone is insufficient identity. | [A37](../archaeology/reference-anchors/INDEX.md#a37) · cross-vault scope |
| DOC · compositional resource | Authored Document identity and structural ownership. Zero or many hosts. | Content changes by admission. Save encodes a chosen revision and binding. | Open a publication in Flint and Folio. A tab title does not determine its type. | [ADR-002](../decisions/register.md#adr-002) · copied resource semantics |
| BLOCK · unit of composition | Authored identity in an owning resource. May have many placements and occurrences. | Retains typed content and intrinsic semantics. Split, merge, move or embed require identity policy. | A Spread supplies Leaf behaviour wherever compatible. A window handle cannot identify the Spread on disk. | [A53](../archaeology/reference-anchors/INDEX.md#a53) · canonical state owner |
| PLACE · attachment in a containing context | An addressable authored placement has an ID, owner/slot and intended target. | Reordering changes location. Save records portable attachments. Removing a reference releases that attachment. | One Block reached through two placements. A search hit has no authored placement of its own. | [A06](../archaeology/reference-anchors/INDEX.md#a06) · follow-target versus follow-slot |
| OCC · particular manifestation | Context plus resolved target/path, with runtime identity when action or focus needs disambiguation. | Created/released per view. A durable Space occurrence record can supply placement identity to a later runtime occurrence. | A narrow reading pane beside a wide one. Persist a logical bookmark without storing its node key. | [A08](../archaeology/reference-anchors/INDEX.md#a08) · restore promises |
| VIEW · projection | A purpose, source selection and presentation strategy. View instance identity if retained. | May be live, deferred or revision-pinned. Can rebuild, change detail or release. | SVG and search HTML can express the same passage. Cached path data alone is no authoritative projection source. | [A49](../archaeology/reference-anchors/INDEX.md#a49) · permitted staleness |
| STREAM · ordered text | Logical sequence within BLOCK, addressed at a revision. No separate durable character IDs. | Text persists through the Block's codec. Insert, delete, replace or slice. | Two identical letters at distinct positions. An inline image is a logical inline unit but has no text character. | [A16](../archaeology/reference-anchors/INDEX.md#a16) · units for embeds |
| MATERIAL · resident realisation | A lifetime/generation local to a materialisation. May implement all or a portion of a stream. | Acquire, reconcile, suspend or evict. May be resident without mounted DOM. | Two editing occurrences can reconstruct independently. A small HTML excerpt may allocate none. | [A38](../archaeology/reference-anchors/INDEX.md#a38) · exact lease owner |
| CELL · transient character instance | Runtime object in MATERIAL. Can anchor zero or many resident endpoints. | Created, moved or retired during editing. Reconstructible after eviction. No durable Cell IDs. | The second of two identical letters has a distinct runtime handle. A Phosphor screen coordinate has another meaning. | [ADR-001](../decisions/register.md#adr-001) · per-renderer correspondence |
| SPAN · HTML renderer element | Native DOM identity within one mount. Mapping to text is a renderer contract. | Reuse across compatible patches, detach on release. DOM identity has no wire representation. | A native caret can address a character SPAN. An SVG glyph or ordinary text node needs another mapping. | [A40](../archaeology/reference-anchors/INDEX.md#a40) · bidi and provisional input |
| PROP · authored standoff property | A typed extent or point, optional definition/target, legacy IDs may be absent or ambiguous. | Create, rebind, clip, retire or clone under type policy. Persist meaning and reconstructible boundaries. | Two coincident properties can have different targets. A hover highlight is temporary. | [A18](../archaeology/reference-anchors/INDEX.md#a18) · cross-block identity |
| GEOM · spatial result | Derived from source and layout context. A cache key is a validity witness. | Recompute on dependency change, release with owner or under a bounded cache policy. | Same text wraps at different widths. Authored position of a material sheet is separate data. | [A50](../archaeology/reference-anchors/INDEX.md#a50) · reflow extent |
| APP · workflow environment | Application definition and optional instance/session identity. Can host many resources. | Launch, suspend, switch or close. Only explicitly authored/session-restorable state persists. | Folio provides reading tools. Merely embedding a Spread does not launch Folio. | [A47](../archaeology/reference-anchors/INDEX.md#a47) · session multiplicity |
| HOST · accommodating context | Slot/owner and current generation. Supports the admitted presentation and operations. | Acquire, transfer, revoke. A persisted window descriptor can create a fresh host. | A Flint tab accepts a Block renderer. File ownership cannot be inferred from focus. | [A05](../archaeology/reference-anchors/INDEX.md#a05) · compatible host minimum |
| CAP · supported operation or facility | Named contract and current target/context. Permission, admission and availability each constrain use. | Capability may appear, disappear or be revoked while content persists. | A Spread Leaf adapter supports coordinated navigation. A registered view does not prove edit permission. | [A45](../archaeology/reference-anchors/INDEX.md#a45) · negotiation |
| REV · evidence of a resource state | Comparable within a declared target, lineage and scope. Several views may describe one revision. | Advances on accepted changes. A historical or saved generation may outlive a live session. | Detect an editor based on an older state. A font-load generation invalidates geometry but leaves text current. | [A38](../archaeology/reference-anchors/INDEX.md#a38) · revision scope and durable comparison |

[Identity across operations](identity-lifecycle.md) · [Cell and coordinate detail](../specifications/text-materialisation.md) · [All Atlas entities](../atlas/INDEX.md)

### Representation Contract

**Experimental extension · 16 December 2026.** A passport describes the resource or representation family. A Representation Contract states the guarantee a particular form supplies to a consumer. Describe its qualified referent and form, generation or observation version, authority and environment, fidelity and completeness, actual admission evidence, and the lifetime and eligibility for reuse. Use the fields that affect the decision. A checked browser State I image, resident State II writer, mounted State III occurrence, and acknowledged file receipt can share a referent and still answer different needs. The [identity matrix](identity-lifecycle.md) explains which names survive. The [representation-flow convention](representation-flow.md) explains which operation can use a resulting representation. [Human-approved assessment](../verification/semantica-representation-flow-i/commission.smp#InformationCirculation)

## Glossary

- [Placement / occurrence](glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Attachment](glossary.md#concept-attachment) — Bind a thing to a declared owner or target.
- [Projection](glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Block](glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Character / Cell / SPAN](glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Folio](glossary.md#term-folio) — A series of source-reading experiments.
- [Model status](glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
