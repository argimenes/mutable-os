# A Document, its occurrences and its evidence

The current hierarchy distinguishes PLACE, OCC, VIEW and HOST. [Relationship types and cardinalities](../../ontology/resource-model.md#representations) · [Lifecycle matrix](../../ontology/identity-lifecycle.md)

### Map 4 · Trace an Entity mention back to its source

**AS-IS · informational and temporal · L1–L3.** Scope is a Document with text reachable through two placements and one entity reference. Source links are the [record definitions](../../archaeology/reference-anchors/INDEX.md#a06), [projection](../../archaeology/reference-anchors/INDEX.md#a08), [fact contract](../../archaeology/reference-anchors/INDEX.md#a25) and [claim schema](../../archaeology/reference-anchors/INDEX.md#a26). Cross-vault target policy and Dossier identity remain open.

```mermaid
flowchart TD
    DOC["DOC · Document"] -->|authored structure| PLACE["PLACE · placement"]
    PLACE -->|owns or references| BLOCK["BLOCK · content"]
    BLOCK -->|text payload| TEXT["TEXT · logical inline sequence"]
    BLOCK -->|carries| PROP["PROP · entity reference"]
    PROP -->|names target| ENTITY["ENTITY · semantic identity"]
    VIEW["VIEW · mounted projection"] -->|resolves placement path| PLACE
    PROP -->|extract with source location| Mention["Mention fact"]
    CLAIM["CLAIM · authored assertion"] -->|participant or qualifier role| ENTITY
    CLAIM -->|may cite passage evidence| DOC
```

A Block ID identifies authored material, a placement ID identifies its attachment, and a view/node key distinguishes a runtime occurrence. One definition can have multiple presentations. The private object-bank placement retaining an open resource has a special lifetime role. Copying it into a semantic ownership diagram would give the wrong answer to “what dies when I remove this reference?” [Canonical identity](../../archaeology/reference-anchors/INDEX.md#a06)

A saved mention is evidence that a reference occurred at a source location at a particular generation. Editing the visible text can change wording or position before that file is saved. A Claim participant and qualifier are authored records with roles. Their existence cannot be inferred from a nearby name. Thesis illustrates the crossing between authorities: transferring a selection copies eligible annotations and records origin, then serialisation explicitly converts coordinates. [Thesis transfer](../../archaeology/reference-anchors/INDEX.md#a27)

**TO-BE.** A navigation request should identify the resource, the authored target and any preferred occurrence. Resolve the current range only when a consumer previews or navigates. Surface missing, ambiguous or stale targets. **TRANSITION.** Preserve unknown fields and distinguish copying content with fresh local identities from displaying another reference. The [glossary](../../ontology/glossary.md) records the competing uses of “Edge” and “Cell”.

**Passports** · [PLACE](../../ontology/entity-catalogue.md#place) · [ENTITY](../../ontology/entity-catalogue.md#entity) · [CLAIM](../../ontology/entity-catalogue.md#claim)

## Glossary

- [Placement / occurrence](../../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Attachment](../../ontology/glossary.md#concept-attachment) — Bind a thing to a declared owner or target.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
