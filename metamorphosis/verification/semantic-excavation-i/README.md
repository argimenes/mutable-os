# Semantic Excavation I

Start with the feature below, then find its stable observation ID in the linked Semantica asset. In the [source-location overlay](evidence.xml), each evidence ID has a full revision or content digest, an owning symbol, span or saved-file locator, and a link back to the observation. The source versions, limitations and recovery recommendation are in the [reciprocal Semanticate review](review.smp).

The revised first-tranche recommendation is the tabbed *Masque of the Red Death* with the separate linear Masque as a control. The assessment `SEI-RevisedFirstRecoveryTranche` supersedes the Leonardo recommendation. Vincent Price and Medieval remain follow-on exemplars. [Reciprocal review](review.smp)

| Feature | Observation | Historical overlay IDs | Chrysalis overlay IDs |
| --- | --- | --- | --- |
| General-purpose Masque reading and commentary | [Repertoire](repertoire.xml) · `SEI.PoeGeneralInk` | `SEI.PoeTabbed`, `SEI.PoeLinear`, `SEI.PoeTextPresentation` | `SEI.Media`, `SEI.Topology`, `SEI.Standoff` |
| Vincent Price composite Page | [Repertoire](repertoire.xml) · `SEI.VincentComposedReading` | `SEI.VincentPrice`, `SEI.VincentInteractions` | `SEI.Topology`, `SEI.Standoff` |
| Medieval positioned image composition | [Repertoire](repertoire.xml) · `SEI.MedievalImageOverlay` | `SEI.Medieval`, `SEI.PoeTextPresentation` | `SEI.Media`, `SEI.Topology` |
| Rich Document admission and persistence | [Repertoire](repertoire.xml) · `SEI.RichDocumentAdmission` | `SEI.Keats`, `SEI.Consciousness`, `SEI.Leonardo`, `SEI.LeonardoLinear`, `SEI.Folio`, `SEI.Save` | `SEI.Media`, `SEI.Topology` |
| Marginalia | [Repertoire](repertoire.xml) · `SEI.Marginalia` | `SEI.Compound`, `SEI.Gloss`, `SEI.Liminal`, `SEI.Sticky` | `SEI.Topology` |
| Inline tabs and Pages | [Repertoire](repertoire.xml) · `SEI.InlineTabsAndPages` | `SEI.HandComposition`, `SEI.HandSavedComposition`, `SEI.Keats`, `SEI.Compound` | `SEI.Flint`, `SEI.Topology` |
| Sticky tabs and spatial notes | [Repertoire](repertoire.xml) · `SEI.StickyTabs` | `SEI.HandComposition`, `SEI.Sticky`, `SEI.ScrollSamples` | `SEI.Topology`, `SEI.Media` |
| Grids and tables | [Repertoire](repertoire.xml) · `SEI.GridAndTable` | `SEI.HandComposition`, `SEI.HandSavedComposition`, `SEI.Leonardo`, `SEI.LeonardoLinear`, `SEI.Consciousness`, `SEI.Table` | `SEI.Topology`, `SEI.Media` |
| Reversible surfaces | [Repertoire](repertoire.xml) · `SEI.ReversibleSurface` | `SEI.HandComposition`, `SEI.Compound`, `SEI.Surface` | `SEI.Topology`, `SEI.Media` |
| Carousels, galleries and slideshows | [Repertoire](repertoire.xml) · `SEI.CarouselGallerySlideshow` | `SEI.CarouselGallery`, `SEI.Leonardo` | `SEI.Media`, `SEI.Topology` |
| Gloss | [Repertoire](repertoire.xml) · `SEI.GlossRepertoire` | `SEI.Gloss`, `SEI.Consciousness` | `SEI.Standoff`, `SEI.Cardex` |
| Footnotes, headnotes, leftnotes and rightnotes | [Repertoire](repertoire.xml) · `SEI.FourNoteEdges` | `SEI.Liminal` | `SEI.Topology`, `SEI.Standoff` |
| Portals and transclusion | [Repertoire](repertoire.xml) · `SEI.PortalAndTransclusion` | `SEI.DotNetEditor`, `SEI.HandComposition`, `SEI.Portal` | `SEI.Flint`, `SEI.Media`, `SEI.CardexWitness` |
| Accordion and Concertina | [Repertoire](repertoire.xml) · `SEI.Concertina` | `SEI.Reading` | `SEI.ScryCurrent`, `SEI.Topology` |
| Sentence and Block spotlight | [Repertoire](repertoire.xml) · `SEI.Spotlights` | `SEI.DotNetEditor`, `SEI.Reading` | `SEI.ScryCurrent`, `SEI.Standoff` |
| Scholarly compositions and Folio | [Repertoire](repertoire.xml) · `SEI.ScholarlyCompositions` | `SEI.Keats`, `SEI.Consciousness`, `SEI.Folio` | `SEI.Media`, `SEI.Topology` |
| Context Menu | [Instruments](instruments.xml) · `SEI.ContextMenu` | `SEI.DotNetEditor`, `SEI.HandInteraction`, `SEI.V1Menu` | `SEI.CurrentCommands` |
| Annotation editing and endpoint provenance | [Instruments](instruments.xml) · `SEI.AnnotationHistorical`, `SEI.AnnotationCurrent` · [Cell Semantics I review](../cell-semantics-i/review.md) | `SEI.DotNetEditor`, `SEI.DotNetClaimPassage`, `SEI.HandInteraction`, `SEI.V1Monitor`, `SEI.DotNetAnchorExcerpt`, `SEI.HandAnchorExcerpt`, `SEI.V1AnchorProvenance` | `SEI.Flint`, `SEI.Standoff`, `SEI.CardexWitness` |
| Drawer interaction and styled labels | [Follow-up source comparison](../annotation-editing-i-design/history.md) · `SEI.AnnotationHistorical`, `SEI.AnnotationCurrent` | `SEI.DotNetMonitorPointerRoutes`, `SEI.HandMonitorWordAndRow`, `SEI.V1MonitorAnchorAndScopes`, `SEI.DotNetStyledAnnotationLabels`, `SEI.V1AnnotationLabelBoundary` | `SEI.Standoff`, `SEI.CardexWitness` |
| Scry | [Instruments](instruments.xml) · `SEI.Scry` | `SEI.ScryV1` | `SEI.ScryCurrent`, `SEI.CurrentCommands` |
| Pipeline Manager | [Instruments](instruments.xml) · `SEI.PipelineManager` | `SEI.Pipeline`, `SEI.CarouselGallery` | `SEI.CurrentCommands`, `SEI.Cardex` |
| CARDex and Persistent Inquiry | [Instruments](instruments.xml) · `SEI.CardexKnowledge`, `SEI.InquiryReviewBoundary` | `SEI.DotNetAdmin`, `SEI.DotNetClaimExport`, `SEI.DotNetClaimPassage` | `SEI.Cardex`, `SEI.CardexWitness`, `SEI.InquiryCandidate`, `SEI.InquiryWitness` |

## Recheck a finding

For a Git locator, read the listed path from the pinned commit in the repository named by the review. The .NET code locator is relative to the byte-matched `codex.netcore-master/` extract. Hand-coded source is in the adjacent `speedy-ts` checkout. Historical Git-tracked saved compositions and graph/text exports are in `codex-data`. The retained v1 code and accepted Chrysalis both use the accepted Mutable commit, in different source trees. Verify local saved files by SHA-256 before interpreting their named Blocks. Existing mounted evidence distinguishes its executable from the later record that published the result.

Source and saved-file observations carry `source-observation`. Previous executed evidence carries `reported-execution` and its original scope. Historical intention is identifiable in the roadmap and its concept-film links. For example, the Scholarly Compositions record links the I3 description of future Spread work. The actual Folio saved file is a separate observation. [Roadmap](../../specifications/chrysalis-i/roadmap.md) · [Historical authority register](../semantic-audit-i/authority-register.md)

The observations and overlays sit outside the adopted register. There were no edits to source archives, saved Documents, or executable files. Existing current source sites remain available through the corresponding locators. Extend the existing observation if later evidence changes its interpretation. Keep the earlier evidence locator and identify the superseding evidence explicitly.

## Glossary

- [Source anchor](../../ontology/glossary.md#term-source-anchor) — The owning symbol, span or content location a reader can recheck.
- [Source revision](../../ontology/glossary.md#term-source-revision) — The exact commit of a source read. A saved-file digest serves that role for unversioned Document bytes.
- [Witness](../../ontology/glossary.md#term-witness) — An authenticated source or observation with a bounded evidentiary scope.
