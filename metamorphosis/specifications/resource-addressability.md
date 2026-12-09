# Universal resource addressability

**REF · L2–L5 · TO-BE.** A caller should be able to ask for the source behind an evidence reference without constructing a Flint tab or knowing which database stores the Claim. The abstract request below describes information required for the case. It prescribes no universal URI, wire format, singleton resolver or index. [Authority matrix](text-graph-authority.md) · [RX05](../ontology/runtime-relationships.md#rx05)

| Addressing concern | Example and boundary |
|---|---|
| Identity | The scoped authored ID of a Document, Block, Entity, Claim, Relationship or evidence child. A title, SQL row number and mounted node key have other meanings. |
| Resource location | A verified local binding locates a native Document, research file, database record or managed asset. A moved file can retain identity; a replacement at the same path can have another identity. |
| Resource reference | A typed pointer identifies its intended target and workspace/origin. Missing targets can remain meaningful references. Lookups may need a declared import mapping. |
| Presentation location | A Window, slot, occurrence or durable placement can disambiguate where to reveal an existing object. The runtime occurrence may already be gone. |
| Historical and passage reference | Resource and Block, optional authored property, coordinate unit, range and version/hash provide proof for cited material. A saved excerpt alone may occur several times. |
| Host selection | Requested mode, installed capabilities, permissions and user preference govern open/reveal. Source proof is independent of which compatible app displays it. |

**TO-BE class view.** One request can be resolved without being presented. The origin and proof qualify the intended identity; runtime locations can vary.

```mermaid
classDiagram
 class REF {
   targetKind
   scopedIdentity
 }
 class PassageProof {
   blockIdentity
   coordinate
   sourceVersion
 }
 class PresentationRequest {
   desiredMode
   preferredHost
 }
 class HOST
 REF "1" -- "0..1" PassageProof : qualified by
 PresentationRequest --> REF : targets
 PresentationRequest ..> HOST : asks for admission
```

| Resource family | Verified resolution starting point | Presentation and failure case |
|---|---|---|
| Document / Block | Scope, resource ID, Block ID and verified binding, optional placement/proof. Live current state and saved version may differ. | Reveal existing compatible occurrence or acquire one. A missing Block, ambiguous repeated placement or dirty divergence needs explicit status. |
| Entity / Claim / Relationship | Canonical identity and record kind. An edge's direction and qualified Claim children are part of interpretation. | Open detail/Pivot where supported. Retired Entity and missing record yield different answers. |
| Mention / evidence reference | Resolve authored property/segments in its owner or resolve ClaimEvidence GUID, then its resource, Block and range proof. | Scroll/highlight only after verification. A historical excerpt can be inspectable even when its current location cannot be established. |
| Space / Trail / Waypoint | Use the Space binding or typed versioned research resource and target. Trail stops reference identified Waypoints. | Open compatible spatial/research view, then resolve the target independently. Retired Waypoint or moved source can break a hop. |
| Dossier | Conceptual curation identity and membership remain open. CARDex placeholder supplies no authoritative resolver. | Surface unsupported capability. Do not manufacture membership from labels. |
| Associated asset | Use owning context, managed reference/digest or verified external location and access rights. | Provide authorised original or preview. Missing, unauthorised and altered asset require different recovery. |

**TO-BE state machine and sequence · CARDex to source.**

```mermaid
stateDiagram-v2
 [*] --> Requested
 Requested --> Resolving: authorise scope
 Resolving --> Historical: saved proof only
 Resolving --> Unresolved: missing or ambiguous
 Resolving --> Admitting: verified target
 Admitting --> Revealed: host ready and target still current
 Admitting --> Unresolved: blocked or target changed
 Requested --> Denied: forbidden
 Historical --> Resolving: explicit alternative version
 Unresolved --> Resolving: user supplies new evidence
```

```mermaid
sequenceDiagram
 actor U as Reader
 participant C as CARDex
 participant R as Resolution role
 participant D as Resource authority
 participant H as Compatible host
 U->>C: Inspect Claim and select evidence
 C->>R: Request citation with original proof
 R->>D: Verify identity, version and coordinate
 alt Exact and allowed
 R->>H: Reveal or acquire compatible occurrence
 H->>D: Revalidate target before highlight
 H-->>U: Reveal passage and temporary range
 else Stale, missing or ambiguous
 R-->>U: Retain excerpt and show reason or version choice
 end
```

**AS-IS boundary.** CardexDetailPane displays Claim evidence. Its Mentions tab can open a verified source passage and its navigation code can discover Documents and look for Flint presentations. The semantic service exposes evidence.resolve. Their existence does not establish a direct evidence-row action or general host-neutral desktop resolver. Proposed C03 joins those responsibilities. Keep archived proof if a stale file, new local edit, failed host admission or late response prevents navigation. [W19](../archaeology/witnesses.md#w19) · [Existing passage formats](../ontology/semantic-knowledge.md#evidence)

For PDF pages, IIIF Canvases and passages across competing editions, see [Folio source correspondence](folio-source-correspondence.md#contract). It specifies how each endpoint contributes evidence to a single resolvable alignment.

## Glossary

- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [IIIF](../ontology/glossary.md#term-iiif) — The International Image Interoperability Framework. Its Presentation Manifest describes Canvases and their painted resources; the Folio proposal relates them to native pages and passages.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
