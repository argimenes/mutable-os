# Text and coordinates · Discriminating scenarios

The existing adopted [Cell Semantics II scenario declarations](../../../semantica/revisions/semanticon-i-cell-semantics-residual.xml) retain their stable IDs, exact clauses and evidence links. The cases below explain their application to the maintained [contract](contract.xml), with original historical source and results preserved.

## Exact coordinate interpretation

In `A😀éB` (decomposed e, followed by the combining acute), five scalars occupy six UTF-16 code units and four default extended grapheme clusters. The ordinary character boundary maps are:

| Character gap | Scalar gap | UTF-16 gap |
| --- | --- | --- |
| 0 | 0 | 0 |
| 1 | 1 | 1 |
| 2 | 2 | 3 |
| 3 | 4 | 5 |
| 4 | 5 | 6 |

Native scalar range [2,4) covers é only. Treating these integers as ordinary character gaps includes B. UTF-16 gap 2 is inside the supplementary scalar; scalar gap 3 (UTF-16 gap 4) is inside é. Ordinary placement refuses an implicit interior target; an earlier admitted scalar point there retains its exact gap and affinity. The character view discloses that no exact ordinary boundary exists. Value edit or removal can remain eligible. Deliberate retarget to ordinary gap 3 selects native scalar gap 4.

[CellSemantics.CharacterBoundary](../../../semantica/revisions/semanticon-i-cell-semantics-residual.xml#CellSemantics.CharacterBoundary) covers supplementary and joined emoji, precomposed/decomposed variants and exact ordinary actions. [CellSemantics.SavedCoordinate](../../../semantica/revisions/semanticon-i-cell-semantics-residual.xml#CellSemantics.SavedCoordinate) covers exceptional native targets and preservation across reopening. Original CSIICharacterBrowserBaseline failed the approved partial-character refusal at `50dd0656ad7d41b6b9a5f18cb63eeaa3b2de6416`; historical CSIICharacterWriter and CSIICharacterBrowser at `3f190b36922d6d89f83c7b2cec06d985a98b2e7b` observed scoped exact placement, cross-leaf segmentation, refusal and native anchor/ID preservation. [Acceptance](../../../verification/cell-semantics-ii/acceptance.md) records 37 affected Node and two mounted Chrome checks, actual environment and route teardown limitation.

## Combining edit and independent working objects

In eX native range [0,1) and opposite-affinity points at scalar gap 1 have exact ordinary images. Inserting a combining acute before X makes the before-affinity point and base-only range interior while the after-affinity point follows the next whole cluster boundary. Native policy preserves their exact scalar intent. Undo/Redo and Save/reopen follow native authorial identity and affinity. A stale character reader refuses, even if replay has restored equal wording. Two eligible views can request their own working Cells; closing one projection leaves the source and peer eligible, and deleted/reinserted working objects need not be identical. Visual division of one TextBlock preserves that logical Block. [CellSemantics.EditChangesBoundary](../../../semantica/revisions/semanticon-i-cell-semantics-residual.xml#CellSemantics.EditChangesBoundary) · [Foundations.LogicalAndVisualDivision](../../../semantica/revisions/semanticon-i-semantic-foundations-i-013-residual.xml#Foundations.LogicalAndVisualDivision).

## Demand and stale input

Ordinary typing in a long TextBlock should preserve native immediate feedback without repeated whole-source segmentation solely for unused ordinary character views. An explicitly requested ordinary character action may need whole-source context to address a cluster across a chunk boundary. Separate read-call, actual string assembly and segmentation work; the existing cache can avoid repeating a segmentation while a new view still validates revision. No universal timing promise follows. [CellSemantics.SharedBoundaryWork](../../../semantica/revisions/semanticon-i-cell-semantics-residual.xml#CellSemantics.SharedBoundaryWork). AEIDrawerDemand in the [source-pinned evidence table](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) concerns one historical ASCII fixture with a sampled demand path; DW-012 and DW-013 remain as recorded.

These discriminators are existing scenarios or constructed elaborations of their meaning. Their historical witnesses retain original scope. No new product execution occurred for integration.

## Glossary

- [Text gap](../../../ontology/glossary.md#term-text-gap) — Boundary between units measured from the named TextBlock's start at its relevant revision.
- [Affinity](../../../ontology/glossary.md#term-affinity) — Side followed by an endpoint at coincident insertion.
- [Witness](../../../ontology/glossary.md#term-witness) — Observed evidence at its actual executable revision.
