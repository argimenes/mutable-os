# Which identity survives?

**TRANSITION · informational / temporal · L1–L5.** This matrix is a set of review expectations, with approved Cell and resource constraints inherited from ADR-001/002. It describes identity, not whether every operation is available. For example a fresh occurrence may still display the original Block. Read the two tables together. [Decisions](../decisions/register.md) · [Reference lifecycle](../specifications/block-synchronisation.md#scenario-e)

<a id="identity-map"></a>
### Map II.3 · Which name can cross a process boundary?

```mermaid
flowchart TD
    DOC["DOC / BLOCK · durable resource or authored target"] --> PLACE["PLACE · attachment identity"]
    PROP["PROP · annotation identity where available"] --> ENTITY["ENTITY · durable semantic target"]
    PLACE --> OCC["OCC · contextual runtime identity"]
    OCC --> VIEW["VIEW · presentation instance"]
    VIEW --> CELL["CELL · runtime character object"]
    VIEW --> SPAN["SPAN · DOM node identity"]
    VIEW --> GEOM["GEOM · derived boxes"]
```

Arrows indicate how one can locate or realise the next item, conditional on the representation. **Scope:** a live passage and its reference. Resource and semantic IDs serve authored lookup; placement can persist with an arrangement. A runtime instance or DOM element is comparable only during its lifetime. Presentation definitions can be named durably even when their instances cannot. A derived box can change while all named identities stay equal. Optional and legacy IDs must be checked before use. [Identity indexes](../archaeology/reference-anchors/INDEX.md#a53) · [Portal targets](../archaeology/reference-anchors/INDEX.md#a51)

**Key** · K keep identity · N create a new identity · R rederive/recreate runtime instance · E end live identity or binding · ? policy open · — operation outside this object's own contract. “Copy” means an independent authored duplicate. “Transclude” adds a live appearance. “Move” assumes a supported move inside its identity scope. Archive retains historical evidence only where the resource has such a contract.

| Object / identity owner | Rename | Move | Edit | Copy | Transclude | Split | Merge |
|---|---|---|---|---|---|---|---|
| Document / resource | K | K in scope | K | N, remap local IDs | K target | ? new resource(s) | ? survivor |
| Block / owning resource | K | K in scope | K | N | K target | K first + N in traced text path | K first, E joined Block in traced path |
| Entity / vault | K | ? across scope | K | N if authored duplicate | K target | ? disambiguation | ? redirects |
| Mention / derived evidence | R display | R source locator | R if wording, bounds or membership change | R for copied assertions | K source evidence | R segments | R segments |
| Claim / semantic authority | K | ? cross-vault | K | N with new role records | K | ? provenance | ? distinct assertions |
| Relationship / semantic authority | K label | ? scope | K if same assertion | N or reject duplicate | K | — | ? deduplication |
| Standoff property / source or shared definition | K | K or remap owner | K unless consumed | N segment, definition policy | K source | ? split identity by type | ? recombine by association |
| Waypoint / research resource | K | K if resolvable | K | N | K | — | — |
| Trail / research resource | K | K in scope | K on reorder | N and remap stops | K | ? new trail | ? stop provenance |
| Portal / definition owner | K | K for relocated panel | K for same definition | N definition, target may stay | K original target | — | — |
| Dossier / local resource owner · proposed | K | K within verified scope | K on reorganising one investigation | N, remap owned entries | K target, N placement | ? fork/ownership policy | ? curator decision |
| Window / shell | K title | K | K layout | N window | — | — | — |
| Application session / app host | K label | K if retained | K | N session | — | — | — |
| Placement / container | K label | K if retained | K in same slot contract | N | N attachment to K target | Depends on resulting placements | E removed attachment |
| Projection / view owner | K | K if retained | K or R by strategy | N instance | N appearance | R affected coverage | R affected coverage |
| Cell / materialisation | — | K if reordered locally | K surviving, E removed | N on materialise | independent or shared optimisation | R or reuse locally | R or reuse locally |
| SPAN / mounted renderer | — | K if reparented | K if compatible | N if materialised | separate DOM at each mount | R or reuse | R or reuse |

| Object | Archive / pin | Delete | Restore | Reload | Transfer between hosts |
|---|---|---|---|---|---|
| Document | K plus version | E live target | K verified generation or N explicit copy | K verified ID | K |
| Block | K plus revision | E live target | K on verified Undo, collision policy open | K if authored identity present | K |
| Entity, Claim, Relationship | ? retention and revision by record kind | E or tombstone by policy | ? verify identity and conflicts | K verified scoped ID | K record |
| Mention | R from pinned source | E current evidence | R from restored reference | R from current evidence | K source, R local display |
| Standoff property | K recorded ID if available | E active segment or mark deleted | K on exact Undo, N for some Ghost restores | K valid ID, legacy ambiguity explicit | K source |
| Waypoint | K if retired | E or retired target | ? reactivation | K | K |
| Trail | ? retention | E current record | ? verify stops | K including authored stops | K |
| Portal | K definition in saved owner | E definition or E binding if target gone | K verified definition | K definition, R panel | K definition, R or retain panel |
| Dossier · proposed | K revision or attributed capture | E selected membership or retire resource by scope | K if exact revision restored | K resource, R occurrences | K Dossier, reacquire host capabilities |
| Window | Save descriptor if supported | E registration | R from descriptor | R | Reuse or N by shell policy |
| Application session | ? supported restore data | E | R unless retained | R | K if retained, otherwise R |
| Placement | K in captured arrangement | E attachment | K on exact Undo | K when authored | K unless transfer authors new placement |
| Projection | Snapshot/pin keeps selected revision | E instance | R | R | K retained or R |
| Cell | Persist reconstructible text/bounds | E removed object | Fresh permitted | R when materialised | Optional reuse within retained materialisation |
| SPAN | Store content or screenshot if requested | E mount/address | R | R | Retain or R as native focus permits |

[Independent Open](../verification/document-instantiation-ii/commission.smp#Independent-Instances) keeps the Document and authored constituent identities in the saved image. A new working instance has a fresh epoch, journal and checkpoint. An intentionally added occurrence keeps its editor and receives independent presentation state. Equal authored IDs alone grant no participation in a live instance or Echo.

**Worked identity trace.** Document D owns paragraph B and property P targeting Entity E. A Portal in another Document references D/B. A third host opens a snapshot of D at revision 7. A rename of D preserves the target after binding verification. Inserting a letter updates B and the live Portal. The snapshot keeps its revision. Copying D creates D′/B′ and remaps local references, while E can remain the target only in a verified semantic scope. A scoped dependency that cannot be remapped can reject the copy atomically. Deleting the Portal's placement leaves B intact. Deleting B leaves a live Portal unresolved. An exact Undo may satisfy its target again. A newly typed lookalike has no such claim. [Scoped-copy refusal](../archaeology/reference-anchors/INDEX.md#a52) · [Structural edits](../archaeology/reference-anchors/INDEX.md#a33) · [Ghost restoration](../atlas/microarchitecture/mutation.md)

**Open for human decision.** Cross-owner moves, archival retention, entity merge redirects, the continuation of a cross-block annotation, pinned-version availability and Dossier identity. These differ from routine recreation of local Cells and DOM, which requires no persistent identity. [Question register](../progress/open-questions.md)

The [Dossier lifecycle proposal](../specifications/dossier.md) supplies review expectations for the two Dossier rows. Cross-owner transfer, package closure and purge remain open. [Dossier cases](../verification/dossier-scenarios.md)

## Glossary

- [Portal](glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Waypoint / Trail](glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Attachment](glossary.md#concept-attachment) — Bind a thing to a declared owner or target.
- [Dossier](glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Character / Cell / SPAN](glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Standoff property](glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Model status](glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
