# Folio · Native Spatial Semantics

[PR1–PR3](../../../verification/folio-recovery-i/approval-iii-and-fidelity-i.smp#Page-Range-Annotation-Observation) record an observation for later recovery. After accepted Spatial Fidelity, [IMP-I-026](../../../verification/folio-c-native-spatial-semantics/README.md) has documentary authority only. Its [candidate assertions](native-spatial.proposal.xml) and [proposed algorithms](native-spatial.alg.md) defer page-range authoring. No new authoring, Graph, Property type or page-range qualification follows.

## Can one annotation cover pages of text?

Yes, for native text and a type admitting multiple Segments. A Document writer can give one [Standoff Property](../../../ontology/glossary.md#term-property) identified Segments in several Blocks. Resolve the intended visible intervals against a single current manifestation. Keep the first and last partial ranges and intervening included whole ranges in logical order. Combine touching compatible ranges in one Block, preserve real exclusions and avoid counting repeated occurrences twice. Project the same Property through each intersecting viewport. Do not infer inclusion of images, margins or unrelated text because they occupy the same paper.

For example, if two adjacent viewports show [0,43) and [43,70) of T, the included T extent across both can be one Segment [0,70). If a reader excludes [24,30), preserve [0,24) and [30,70) separately. Existing representation supports this distinction. Folio has no qualified end-to-end creation or projection path for this use case.

## Three intentions

A reference to original physical pages 12–14 needs source identity and separate decisions for nontext extents. An annotation over the text seen there follows the native text under its own tracking rules. The current page break merely partitions a display. Editing can move the words to different pages. Never use a hidden annotation as the display preference. Evaluate ordinary multi-Segment reuse first if the authorial use case arises. [Q43–44](../../../progress/open-questions.md#q43) and [DW-067–070](../../../semantica/deferred.md#dw-067-folio-pagination) remain independent.

## How should a gutter or column be represented?

[Spatial representation disposition](../../../verification/folio-spatial-fidelity-i/corrected-import-authority.smp#Spatial-Representation) · [Measured two-column result](../../../verification/folio-spatial-fidelity-i/corrected-import.md)

A recurring region of empty space is evidence for a reading layout. Explicit source structure, where supported, carries more weight. In this reading, Folio derives column placement from frames. Persisting column membership on a whole TextBlock would give the wrong answer for a passage that starts in the right column and continues in the next page’s left column.

A Standoff Property can associate spatial information with an intended range of text across Blocks. A Block Property can describe presentation of an entire Block. An author may also intend a composition expressed through Block topology. Those intentions need separate evidence. This observation leaves the gutter unannotated and introduces no relation, new Property type, duplicated placement store or decision on authored topology. Detailed source correspondence stays deferred.

## Glossary

A [scalar gap](../../../ontology/glossary.md#term-text-gap) counts from one Block's start. A [viewport](../../../ontology/glossary.md#term-viewport) shows one current half-open interval. A [Property](../../../ontology/glossary.md#term-property) carries the annotation identity across its Segments.
