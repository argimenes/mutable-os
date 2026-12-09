# Workspace exchange, reconciliation and optional co-editing

**EXCHANGE · L2–L5 · TO-BE investigation.** Three problems have different owners. Local occurrences need coherent revisions. Independent researchers need selective exchange across diverging workspaces. An invited live agent needs bounded authority for a particular task. Only the first two are foundational. Local ordering, source validation and an attributable acceptance are common to all three. The Phase II CodeMirror evidence demonstrates how different views can reconcile within one local workspace. [Approved decision](../decisions/register.md#adr-005) · [Local occurrence evidence](block-synchronisation.md)

### What travels with a selection?

| Selection | Meaning to preserve and dependency question |
|---|---|
| One Document | Current or declared saved version, Block/placement identities, authored annotations and definitions, target identifiers, assets and passage context. Does the recipient need independent editing or a source copy? |
| Collection of resources | Independent roots, membership, cross-references and selected versions. Include a shared dependency once under its identity. |
| Semantic subgraph | Selected Entities, aliases, directed edges, Claims with ordered participants/qualifiers and evidence. Traversal to every neighbour changes both scope and disclosure. |
| Trail or Dossier | Curated order, rationale, Waypoint target and passage proof, selected commentary and locally resolvable sources. Dossier ownership remains proposed. |
| Entire workspace | Explicit scope, authorities, independent resource versions, assets and manifest. A research exchange has different recovery promises from a full backup. |
| Changes or contributions | Base/ancestor where known, predecessor or derivation mapping, changed/deleted items, author, acceptance scope and dependencies. Without common ancestry there may be no safe automatic ordering. |

**Existing boundary.** Mutable Ink v1 captures one authored Document and a separate, bounded read-only SQL slice. It checks capture currency and member integrity and can include verified originals. Copy-import does not integrate the auxiliary slice as authoritative local mutations. This supplies witnesses for preserving identities in transport, excluded/unresolved data and content hashes. It does not settle general package representation, transitive closure or reconciliation. [A69](../archaeology/reference-anchors/INDEX.md#a69)

```mermaid
flowchart LR
 S["Select roots and versions"] --> D["Classify dependencies"]
 D --> R["required to interpret selection"]
 D --> O["optional context or assets"]
 D --> E["external or locally resolvable"]
 D --> M["unavailable or intentionally omitted"]
 R --> V["preview closure, origin and omissions"]
 O --> V
 E --> V
 M --> V
 V -->|explicit export| P["portable contribution"]
```

For a Claim, retain its statement identity, children, roles, order and referent identities. A qualified Time needs enough context to identify its expression. Evidence needs source identity, locator, coordinate and version, even if a source edition cannot be distributed. An external source may remain a resolvable reference. An optional facsimile can be omitted with reason. A required missing definition that makes the data invalid should block applying the dependent operation or remain an explicitly staged unresolved item. Include original contributor, source attribution, previous identities/revisions where known, asset integrity and transformation history. A hash can prove byte equality but cannot authenticate a contributor. Dependency closure, privacy boundaries and portable proof of identity require human policy.

<a id="review"></a>
### Import as a scholarly review

```mermaid
flowchart LR
 P["Inspect incoming selection"] --> C["Compare identities, lineage and dependencies"]
 C --> N["No match: new identity or stage"]
 C --> S["Recognised identity: compare versions"]
 C --> H["Similar label: inspect candidate"]
 S --> D["Show local dirty or divergent versions"]
 N --> R["Researcher reviews each outcome"]
 D --> R
 H --> R
 R -->|accept selected items| V["revalidate local state and record mappings"]
 R -->|defer or reject| X["retain decision without authored mutation"]
```

| Encounter | Inspect | Deliberate outcome and recovery |
|---|---|---|
| Same recognised Entity ID | Compare kind, origin, known revisions and proposed changed fields. | Reuse verified referent, compare changes or reject. Same ID with incompatible identity evidence is a collision. Quarantine or explicitly remap with provenance. |
| Different IDs, same name | Show aliases, descriptions, dates, source evidence and incoming/outgoing links. | Keep separate, record candidate equivalence or review a merge and all dependant remaps. No name-only collapse. |
| Claim concerns existing Entity | Match endpoint identities and roles, preserve Claim and child identities. | Accept new Claim or recognise a prior import. Repeated roles must survive. |
| Claim contradicts local Claim | Show competing statements, attribution, time and evidence side by side. | Keep both and optionally annotate disagreement. An inconsistency of interpretation alone creates no revision conflict. |
| Unavailable target in an annotated Document | Distinguish well-formed external ID from invalid role, wrong-kind target or malformed locator. | Resolve locally, carry as explicitly unresolved, include dependency or omit dependent item. Reject structurally invalid mappings. |
| Dirty Document also in package | Compare resident content, last save and incoming version, and identify common ancestor if known. | Retain both versions, stage a merge, fork or reject. Preserve unsaved local work and explicit Save. A fresh local edit invalidates a prior approval preview. |
| Imported Trail cites existing Documents | Compare targets, versions, placement and passage proof. | Reuse verified resources and add Trail membership. Surface stale or ambiguous Waypoints separately. |
| Older, newer or divergent revision | Inspect proven ancestry, scope and semantic diff. Local and external revision integers may be incomparable. | A proven descendant can be offered, an older version retained as history, divergence compared or forked. No automatic overwrite by timestamp. |
| Partial selection | Recompute dependency classification and preview consequences. | Include necessary meaning, retain an external pointer, stage unresolved or deselect dependent items. Preserve an account of excluded items. |
| Retry, cancellation or partial failure | Identify the reviewed selection, mapping and accepted local mutations. | Cancel freely before acceptance. Detect duplicate acceptance, revalidate changed inputs and report committed/staged work. Atomicity across independent owners, compensating actions and undo scope are open. |

```mermaid
flowchart LR
 E["Recognised referent"] --> A["Claim A, local historian"]
 E --> B["Claim B, visiting researcher"]
 A --> X["Passage in edition X"]
 B --> Y["Passage in edition Y"]
 A -. scholarly disagreement .-> B
```

Compare and filter by author, selected scope, conflicting version, missing dependency or ambiguous identity. Let the researcher inspect source proof before changing a mapping. Preview the effect of a merge on participants, edges and citations, including self-links and duplicates. Preserve a receipt for what was accepted, rejected, retained separately or remapped. The imported author's attribution and the local acceptor's responsibility are distinct.

### Optional AI co-editor

A human can request a suggested textual revision, commentary, a new Mention, a proposed Entity/Claim, semantic enrichment or a curated Dossier. A grant could specify resource IDs, permitted logical operations, duration, allowable source disclosure and whether review is required per operation. The exact capability and review UX remain open. A remote service receives only authorised context. The local authority verifies the current revision, range proof, allowed operation and typed references. A proposal may remain a draft, be rejected, or be applied under the grant. Mutating a DOM node, Cell or panel bypasses that contract. [Existing scholarly authoring](../atlas/knowledge/interactions.md) · [Retrieval consent](../archaeology/knowledge-persistence.md)

```mermaid
sequenceDiagram
 participant H as Researcher
 participant A as Invited AI
 participant L as Local authority
 participant V as Local views
 H->>A: Scoped task and permitted context
 A->>L: Proposed operation and expected source revision
 L->>H: Show change, origin and stale or missing inputs
 H->>L: Approve within grant or decline
 L->>L: Recheck authority, revision and target
 L-->>V: Publish accepted local result or conflict
```

An agent suggesting a change to revision 8 cannot apply it blindly after the user edits revision 9. Reacquire the passage and show the revised proposal. Record proposal origin, source context, human acceptance or delegated authority and authored result. Document changes follow Document Undo/Redo and manual Save. A canonical semantic change follows its own audited recovery path. A declined suggestion has no authored effect. An unavailable provider leaves local editing and knowledge operations available. No live peer protocol is required by this scenario.

For a worked exchange between a human researcher, an AI participant and a recipient curator, see the [DCP contribution and acceptance contract](dialectic-collaboration.md).

## Glossary

- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Facsimile](../ontology/glossary.md#term-facsimile) — An image of a source page.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
