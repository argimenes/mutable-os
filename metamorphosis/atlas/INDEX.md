# Architecture Atlas

**I5-C to I6 · proposed for review.** Follow a late Minimap, an inspector and two independent registries through shared frame scheduling, component release and geometry validity. [Computational coherence](computational-coherence.md) · [Investigation and evidence](../verification/computational-coherence/report.md).

**Chrysalis representation flow · AS-IS assessment.** Follow a native representation from its producer through admission, reuse, delivery or retirement. Includes codebase coverage, Explorer and Save-to-CARDex worked examples, and the economic review. [Chrysalis representation-flow map](representation-flow/README.md)

**Chrysalis capability planning.** Follow a qualified or proposed public boundary to its owner, first consumer and tests. The recovery register explains which historical Blocks and concept-film scenarios merit a new increment. [Capability Ledger](capability-ledger.md) · [Block Repertoire Recovery Register](block-recovery.md) · [Authoritative roadmap](../specifications/chrysalis-i/roadmap.md).

**Chrysalis I · refined vertical slice.** [Try the existing text prototypes](../../atlas-viewer/prototypes/chrysalis.html) · [Approved dispositions and refinement matrix](../specifications/chrysalis-i/refinement.md). Inspect how SHELL, WIN, APP, DOC, TEXT and the three SDKs cooperate in the first proposed incarnation. [Review package and Atlas amendments](../specifications/chrysalis-i/README.md) · [Thirty interaction sequences](../specifications/chrysalis-i/sequences.md).

**Extension-First architectural review · submitted for human review.** [Core and application reassessment](../progress/phase-reports/EXTENSION_FIRST_ARCHITECTURAL_REVIEW_REPORT.md) · [Audit and coverage](extension-first-audit.md) · [Ten construction exercises](extension-first-exercises.md) · [Requirements readiness](../verification/requirements-readiness.md).

**Declarative relationality.** Follow a Leaf’s owner restriction, a Table’s shape invariant and a new manuscript plate entering an existing Figure. [Block composition contracts](../specifications/relational-contracts.md) · [SDK construction exercise](../specifications/relational-contracts.md#exercise) · [Requirements case](../verification/requirements-readiness.md#rt08).

Begin at [OS · Mutable operating environment](../ontology/entity-catalogue.md#os). Choose a constituent, then follow its parent, children, collaborators, evidence or review witness. This is a hierarchy of questions an architect can ask. It makes no commitment to classes or service boundaries.

**Interaction Mutability.** Follow a source selection into Scry, inspect compatible typing intentions and trace the return to the editor. [Mode investigation](interaction-mutability.md) · [Prospective SDK contracts](../specifications/sdk-interactions.md).

**Capability Independence.** Follow a resource through a missing, replacement and restored provider. [Category contracts, Dossier composition and DCP](capability-independence.md) · [Contraction evidence](capability-independence.md#contraction).

**Coherence cadences.** Trace one edit from acceptance to the next measured layout. [Cadence passports](coherence-cadence-passports.md) · [Principle of Temporal Leverage](../constitution/coherence-cadences.md).

**Foundational data structures.** [Nexus operations and structure passports](data-structure-passports.md) · [Modelling convention](modelling.md) · [Initial review and pre-implementation gate](../verification/foundational-data-structure-review.md).

**Phase V reading paths.** [Trace ten edits character by character](microarchitecture/core-mutation-traces.md) · [Follow a source witness](../archaeology/core-editor-lineage.md) · [Inspect per-operation costs and ownership](../specifications/core-editor-operations.md).

**Phase IV reading paths.** From [SHELL, WIN and APP](../specifications/desktop-runtime.md) descend to [runtime entities](../ontology/runtime-passports.md), [named relationships](../ontology/runtime-relationships.md), [input and commands](../specifications/interaction-runtime.md), [UX anatomy](desktop-anatomy.md) and [workflow sequences](interaction-workflows.md). Follow the [trace index](../verification/runtime-traces.md) back from a witness to its source and acceptance case.

**Phase III reading paths.** Magnify [SEM into the workspace graph and its branches](knowledge/INDEX.md), or follow [Mutability across identity, composition, references and provenance](mutability.md).

<a id="hierarchy"></a>
### Map II.0 · Magnify Mutable OS

**TO-BE · structural · L0–L4 overview.** Edges mean “investigate under”. The [passport tree](../ontology/entity-catalogue.md#os) supplies the complete drill-down and cross-links. The [source inventory](../archaeology/source-inventory.md) and [Phase II directive](../constitution/phase-ii-directive.md) guide the decomposition. Detailed module boundaries remain open.

```mermaid
flowchart TD
    OS["OS · Mutable"] --> SHELL["SHELL · desktop"]
    OS --> RESOURCE["RESOURCE"]
    OS --> SEM["SEM · knowledge"]
    OS --> MAT["MAT · material"]
    OS --> STORE["STORE · persistence"]
    OS --> EXT["EXT · extensions"]
    RESOURCE --> DOC["DOC · Document"]
    DOC --> BLOCK["BLOCK"]
    DOC --> VIEW["VIEW · projections"]
    BLOCK --> TEXT["TEXT · editing"]
    BLOCK --> SYNC["SYNC · coherence"]
```

| L1 branch | Descend to a constituent | Detailed operation or case |
|---|---|---|
| [SHELL](../ontology/entity-catalogue.md#shell) | [APP → HOST](../ontology/entity-catalogue.md#app), [WIN](../ontology/entity-catalogue.md#win), [INPUT → SEL](../ontology/entity-catalogue.md#input) | [Host a Spread in Flint and Folio](../specifications/block-sovereignty.md#host-contract) |
| [RESOURCE](../ontology/entity-catalogue.md#resource) | [DOC → BLOCK](../ontology/entity-catalogue.md#doc) → [TEXT](../ontology/entity-catalogue.md#text) → [MATERIAL → CELL](../ontology/entity-catalogue.md#material) | [Rebind a deleted endpoint](../specifications/text-materialisation.md#endpoints) |
| [DOC projections](../ontology/entity-catalogue.md#view) | [OCC](../ontology/entity-catalogue.md#occ), [SPAN](../ontology/entity-catalogue.md#span), [GEOM](../ontology/entity-catalogue.md#geom) | [Invalidate a cache](microarchitecture/operations.md#invalidate) |
| [TEXT](../ontology/entity-catalogue.md#text) | [STREAM](../ontology/entity-catalogue.md#stream), [MUT](../ontology/entity-catalogue.md#mut), [PROP → RANGE](../ontology/entity-catalogue.md#prop) | [Insert, delete, replace, split or join](microarchitecture/operations.md#mut) → [affinity at the cut](microarchitecture/operations.md#affinity) |
| [SEM](../ontology/entity-catalogue.md#sem) | [Entity](../ontology/entity-catalogue.md#entity), [Mention](../ontology/entity-catalogue.md#mention), [Claim](../ontology/entity-catalogue.md#claim), [Relationship](../ontology/entity-catalogue.md#rel) | [Distinguish a copied assertion from live evidence](../ontology/identity-lifecycle.md) |
| [MAT](../ontology/entity-catalogue.md#mat) | [Portal](../ontology/entity-catalogue.md#portal), [Waypoint](../ontology/entity-catalogue.md#waypoint), [Trail](../ontology/entity-catalogue.md#trail), [Dossier](../ontology/entity-catalogue.md#dossier) | [Resolve a deleted or moved target](../specifications/block-synchronisation.md#scenario-e) |
| [STORE](../ontology/entity-catalogue.md#store) | [Resource](../ontology/entity-catalogue.md#resource) / [REV](../ontology/entity-catalogue.md#rev) | [Read captured revision after eviction](../specifications/text-materialisation.md#release) |
| [EXT](../ontology/entity-catalogue.md#ext) | [CAP](../ontology/entity-catalogue.md#cap) / [HOST](../ontology/entity-catalogue.md#host) | [Handle a missing intrinsic capability](../specifications/block-sovereignty.md#dependencies) |

<a id="axes"></a>
### Inspect by dimension or perspective

Choose a row for the dimension and a column for the perspective. Switch back to the same entity through the linked passports.

| Dimension | AS-IS evidence | TO-BE map / witness | TRANSITION judgement |
|---|---|---|---|
| Structural | [Spread registration](../specifications/block-sovereignty.md#observed) | [Resources and placements](../ontology/resource-model.md#containment) | [Which identity survives](../ontology/identity-lifecycle.md) |
| Behavioural | [Range rules](microarchitecture/mutation.md) | [Source deletion](../specifications/block-synchronisation.md#scenario-e) | [Endpoint cases](../specifications/text-materialisation.md#endpoints) |
| Interactional | [Native routing](macroarchitecture/input.md) | [Two editors](../specifications/block-synchronisation.md#scenario-b) | [Host boundary](macroarchitecture/desktop.md) |
| Informational | [Document/Entity relationships](macroarchitecture/objects.md) | [Change information](../specifications/block-synchronisation.md#change) | [Coordinate alternatives](../specifications/text-materialisation.md#coordinates) |
| Presentational | [Character DOM](microarchitecture/text.md) | [SVG](../specifications/block-synchronisation.md#scenario-c) | [General and specialist hosts](../specifications/block-sovereignty.md) |
| Extensibility | [Registration / refusal](../archaeology/reference-anchors/INDEX.md#a46) | [Capability dependencies](../specifications/block-sovereignty.md#dependencies) | [Shared infrastructure](../specifications/shared-infrastructure.md) |
| Operational | [Resident leases](../archaeology/reference-anchors/INDEX.md#a38) | [Acquire and release](../specifications/text-materialisation.md#release) | [Unloading and rebinding](../specifications/block-synchronisation.md#scenario-e) |
| Temporal | [Historical preimages](../archaeology/historical-lessons.md) | [Pinned and live sources](../specifications/block-synchronisation.md#scenario-e) | [Lifecycle matrix](../ontology/identity-lifecycle.md) |
| Mutability | [Rename, rebind, split, retire and restore](mutability.md) | [Reconcile an imported contribution](../specifications/workspace-exchange.md#review) | [Knowledge maturity](../progress/entity-coverage.md#knowledge) |
| Performance | [Recorded workloads](../archaeology/historical-lessons.md) | [Locality model](../verification/evidence-plan.md#locality) | [Experiment-dependent cells](../progress/entity-coverage.md#text) |

### Phase I map index

| View | Maps | Question |
|---|---|---|
| [Ecosystem](ecosystem/context.md) | 1 · Context, 2 · Domain decomposition | Where do working state, native files and graph records live? |
| [Desktop](macroarchitecture/desktop.md) | 3 · Desktop and applications | Who owns the window when a Document moves? |
| [Objects](macroarchitecture/objects.md) | 4 · Document, placement and semantics | How does one passage appear twice and refer to an Entity? |
| [Input](macroarchitecture/input.md) | 5a–c · Ownership, embedded shortcut and SVG composition | Who may consume an event? |
| [Text](microarchitecture/text.md) | 6 · Text, Cell, SPAN and property | Which identities survive unmount and save? |
| [Mutation](microarchitecture/mutation.md) | 7 · Replacement and annotation lifecycle | Which endpoints move and what happens to retired words? |
| [Rendering](microarchitecture/rendering.md) | 8 · Geometry dependencies | Which occurrence needs layout after an edit? |
| [Coverage](../progress/specification-matrix.md) | 9 · Coverage matrix | Which propositions need deeper evidence? |

[Modelling conventions and dimensions](modelling.md) · [Draft specification entry points](../specifications/INDEX.md) · [Review questions](../progress/open-questions.md)

**Phase III-B reading path.** Follow a historical question about wording, identity and geography into a result, its source and a proposed CARDex interaction. [Semantic viewers and research instruments](knowledge/research-instruments.md#queries) · [Workbench](../specifications/cardex-workbench.md)

**Dossier as an authorable environment.** Follow a [captured Atlas interaction](dossier/atlas-witness.md) to the [capability decomposition](dossier/decomposition.md), [research instruments](dossier/instruments.md), [template and AI authoring](dossier/authoring.md) or [three composed environments](dossier/compositions.md).

## Glossary

- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Passport](../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
