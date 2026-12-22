# Editor · Text and coordinates

Status: existing authorial meaning accepted through [Exegesis I-010](../../../verification/exegesis-i/editor-architecture/acceptance.md). Structural placement candidate under SEMANTICON-INTEGRATION-I-007. [Formal contract](contract.xml) · [Behaviour](behaviour.alg.md) · [Scenarios](scenarios.md).

## Responsibility

Provide the authored text stream of one qualified TextBlock, its exact native coordinates and its ordinary logical-character boundary. A TextBlock has independent identity in its authored Document even when empty, temporarily unmounted, split visually across containers or shown through an eligible binding. Its enduring identity, actual text and placement are related through [domain foundations](../../../ontology/domain-foundations.md#1-document-block-and-composition) and OwnerQualifiedIdentity. A real authorial division creates distinct Blocks. A separately mounted occurrence preserves its own projection lifetime.

The [Cell abstraction](contract.xml#CellCharacterAbstraction) denotes one extended grapheme cluster under the documented default segmentation policy in ordinary reading and authoring. Ordinary consumers can address character positions and gaps through a shared exact mapping. The current native writer, wire and working scalar projection retain scalar units; browser text and native selection machinery use UTF-16 in their own boundaries. Exact address translation is scoped to a particular source and revision. Character boundaries can span internal storage partitions or change when neighbouring scalars change. Native scalar format and the authored string survive ordinary reads, writes, history and Save.

A logical Cell need not be allocated as a working object. An optional working scalar projection can serve a specific consumer; surviving working objects retain local identity while their projection lives. Different projections can materialise independently. Replay and reopening preserve authored text, anchors and marks independently of the identity of old projection objects. MI-001 and MI-003 record the corrections to conflating logical character and representation, or inferring shared Cell objects. The earlier Ephemeral Text Stream intent and experimental Cell assets remain independently governed and may inform engineering under their original scope.

A previously admitted scalar endpoint can be interior to a current grapheme. [CellCoordinateContinuity](contract.xml#CellCoordinateContinuity) preserves it and requires explicit disclosure of the lack of an exact ordinary image. Inspection, supported value change and removal remain possible. Deliberate eligible retargeting chooses a valid destination without implicitly widening, snapping or normalising the old anchor. The native writer follows the separately registered scalar affinity and edit/replay contract. [CharacterBoundaryCoherence](contract.xml#CharacterBoundaryCoherence) and [CharacterAnchorEditAdmission](contract.xml#CharacterAnchorEditAdmission) retain exact source revision, directed selection, IME, editing/history and deliberate placement responsibility.

## Shared governing authorities

| Authority | Composition with this home |
| --- | --- |
| [OwnerQualifiedIdentity](../../../semantica/entities.xml#OwnerQualifiedIdentity), [ConservationOfIdentity](../../../semantica/entities.xml#ConservationOfIdentity), [DocumentContainerRepresentationalIndependence](../../../semantica/revisions/semanticon-i-semantic-foundations-i-013-residual.xml#DocumentContainerRepresentationalIndependence) | Identify the actual authored Block, shared source and independent occurrence. Retain canonical DocumentBlock target and current legacy transition scope. |
| [RespectSemanticNonEntailment](../../../semantica/revisions/semanticon-i-cell-semantics-residual.xml#RespectSemanticNonEntailment), [SurvivingIdentityIndependentLifetime](../../../semantica/revisions/conservation-and-temporal-opportunity.xml#SurvivingIdentityIndependentLifetime) | Independently establish meaning, object identity, ownership and lifetime; preserve surviving things and retire dependent projections at their actual boundary. |
| [QualifiedChangeGranularity](../../../semantica/revisions/conservation-and-temporal-opportunity.xml#QualifiedChangeGranularity), [DemandAndEffectiveOutcomeEconomy](../../../semantica/revisions/conservation-and-temporal-opportunity.xml#DemandAndEffectiveOutcomeEconomy) | Keep local edits and optional derived character reads bounded by their affected units; justify whole text work when needed. |
| [Standoff](../standoff/intent.md), [native authoring and history](../authoring-and-history/intent.md) | Use native scalar anchors and policies, exact qualified Property and Segment references, admitted current writer and replay. |
| [Native Save](../../persistence/native-save/intent.md), [saved-source index](../../persistence/saved-source-index/intent.md) | Capture and persist exact native text and scalar extents; verify the actual saved generation when reading coordinates in derived retrieval. |

## Materialisation and open engineering

The selected current Node.js/TypeScript writer uses scalar text gaps, bounded string leaves and cumulative scalar and UTF-16 indexes. Its character-facing SDK reads the source at one revision, segments contextually and derives exact mappings without Cell allocation. Browser-native input translates UTF-16 against the current source and owns local selection. These mechanisms are documented in [E1 of the accepted review](../../../verification/exegesis-i/editor-architecture/authorial-review.md#e1--authored-text-character-boundaries-and-independent-projections), with original-pinned locators ANI.Site024–026, ANI.Site028–029, ANI.Site032, ANI.RC13, ANI.Site080, P16/P17 and E08 in the [source table](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv).

A plausible equivalent current-stack implementation requires exact text storage, revision-scoped mapping, registered policies and local editable projections where demanded. Leaf shape, page capacities, cache keys, and platform segmentation machinery are engineering choices subject to actual fidelity and locality. The documented default segmentation and admitted compatibility must survive. Repeated character demand remains DW-012 investigation, and the observed route-observer late teardown remains DW-013 at its original scope in the [deferred register](../../../semantica/deferred.md). No scalar-coordinate migration or new performance decision is adopted by this placement.

## Glossary

- [Cell](../../../ontology/glossary.md#term-cell) — Logical character occurrence; the current optional scalar working object has projection-local lifetime.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — Zero-based boundary in the stated coordinate unit and source Block; range end is exclusive.
- [Owner-qualified identity](../../../ontology/glossary.md#concept-owner-qualified-identity) — Owner and local Block identifier together address an authored Block.
- [Revision](../../../ontology/glossary.md#term-revision) — Identified state of the native owner or pinned repository, as specified.
