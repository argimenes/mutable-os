---
id: FOLIO-SOURCE-CORRESPONDENCE
model: TRANSITION
status: investigation-approved
baseline: 5fb9eabbd40ea579d26b6df4ff7f4fce326327ee
entities: [CORRESPONDENCE, REF, DOC, BLOCK, CLAIM, SQUERY, DOSSIER]
witnesses: [W48, W49]
verification: [FV01, FV02, FV03, FV04]
---
# Folio · source correspondence and scholarly editing

A scholar reading a translation in Flint should be able to ask which words or image regions support it, who made the alignment, and whether a later edition changes the reading. A colleague opening a Claim in Dossier should be able to check the same evidence after Folio closes. **Source fidelity, independently editable counterparts and attributable correspondence are the proposed foundation.** A saved Spread is one way to present those resources. A paper with three transcriptions needs no privileged pair of Leaves.

<a id="evidence"></a>
## What Mutable already establishes

AS-IS observations at revision `5fb9eabb`. Three acquisition and editing paths have different preservation guarantees.

| Path and source witness | Evidence available today | Boundary that matters to a researcher |
|---|---|---|
| Folio publication import · `folioRouter`, `extractPublication`, `publicationDocument` | A local file or HTTPS PDF can become a native publication with a new Document ID. The original and extracted images have content digests. LiteParse supplies layout candidates with OCR disabled. The importer keeps page frames, presents uncertain table material as reading text and builds a Spread with two Leaves. | It removes temporary source-run properties. The five additional articles in the Folio III study were born digital, including the article *about* OCR. Page fidelity and a working selection do not establish a durable passage alignment or scan recognition. [Import route](../../server/folio-router.mjs) · [Publication construction](../../server/folio-publication.mjs) · [Folio III findings and visual evidence](../../FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md) |
| General PDF and IIIF resource loaders · `pdfText`, `normalizeIIIF`, `validResourceAnchor` | PDF page regions have a snapshot, asset digest, page index, view box and region. PDF text runs retain geometry and UTF-16 offsets into immutable extracted text. IIIF Canvas regions identify the Manifest, Canvas, snapshot, dimensions and rectangle. The loader reads a subset of Presentation 3 and Image API 2/3. | An edited Block can diverge from a captured run. A retained Manifest can describe an image whose bytes are unavailable. The current Manifest reader handles one embedded image painting per supported Canvas and leaves external annotation/OCR pages unacquired. [PDF model](../../src/pdf/model.ts) · [IIIF projection](../../src/iiif/model.ts) · [Canvas anchor](../../src/iiif/resource-anchor.ts) · [Shared region types](../../src/resources/resource-anchor.ts) |
| Academic OCR import · `parseOcr` and `academicDerivative` | ALTO and PAGE XML can supply regions, reading order, confidence, words and coordinates. The parser records uncertainty, including ambiguous order or mismatched word and line text. A derived native fragment records snapshot, source asset, page and captured line runs. | This is intake of existing OCR output. The derivative preserves the original alignment through subsequent edits as historical evidence. OCR generation and reconciliation of today's edited text require separate capabilities. [Parser](../../src/academic/ocr.ts) · [Derivative](../../src/academic/derivative.ts) · [Fixtures and assertions](../../src/academic/academic.test.ts) |
| Semantic reading · Folio III ranges, Scry and Gloss | The reader maps a selection on reconstructed pages to versioned native Block ranges. Flint can show the publication in continuous form. Linked Entity References, Gloss and manual Save already have native owners. | A mention identifies its referent. Attaching a passage to a Claim is a further scholarly act. A visual Thread can reveal an existing mention without proving equivalence between a PDF region and an edited paragraph. [Range adapter](../../experiments/folio/iii/ranges.mjs) · [Continuous reader](../../src/rendering/folio-manifestation.tsx) · [Semantic operations, OP12](semantic-operations.md) |

<a id="contract"></a>
## What a host must be able to resolve

TO-BE contract. A researcher can acquire a source before creating any counterpart, transcribe one leaf without extracting an entire volume, and retain rival editions side by side. The following records describe responsibilities. Their physical packaging is open.

| Record and responsible party | Identity and minimum evidence |
|---|---|
| External source and capture · acquisition | Record the provider's work or edition identifier where supplied, requested and resolved locations, acquisition time, media type, attribution, rights and access scope. Give each capture an identity and retain a content digest for each stored original. Distinguish a catalogue identity, a manifestation/edition, the captured bytes and the local storage binding. A mirror may supply identical bytes; the same URL may later serve a revised edition. Preserve both acquisition histories. |
| Extraction run · extraction service | Pin inputs, engine/version, language and layout options, date, output and diagnostics. For text PDFs, retain the text layer and its coordinate transform. For scans, prefer supplied OCR with its original XML and units; where needed, a separately invoked OCR engine may propose text and regions. For mixed pages, record which regions used which method. Preserve reading order, headings, columns, footnotes, captions, tables and uncertain boundaries as candidates a reader can inspect. |
| Editable counterpart · native Document owner | A diplomatic transcription, normalised text, translation or critical edition can each have its own Document identity, language, author, ordered Blocks and revisions. Record derivation from the selected source captures, extraction run or earlier counterpart. A scholar can edit, fork or manually save a counterpart in Flint. Corrections, expanded abbreviations, omissions and supplied words need attributed editorial history and access to the earlier reading. |
| CORRESPONDENCE · designated local owner | Give each alignment a stable scoped ID and revision, relation kind, ordered groups of source and counterpart references, coverage, originator, method, and review decision. A publishable correspondence has one or more endpoints on each side. Keep unaligned material and gaps visible as such. Multiple scholars can record conflicting alignments to the same passage. A citation can pin the alignment revision it used. |
| Claim evidence · Claim owner | Record the Claim, evidence child's identity, supporting or challenging role, cited edition and versioned passage or region proof. A citation through a translation can retain the translation passage, its relevant correspondence revision and the consulted original. Preserve who attached it and when. A disputed alignment qualifies that evidence. It does not automatically reverse the Claim. [Authority and inspection](text-graph-authority.md) |

**Coordinate contract.** A PDF endpoint names the captured bytes, page index and region in declared page coordinates, including the view box and transform needed for crop or rotation. An IIIF endpoint names the captured Manifest and Canvas, its coordinate space and region. Record the painting body or layer when the distinction matters, and its captured identity when available. An OCR selector identifies the dataset, page, region/line identifiers, units and geometry. A native passage references the Document, Block or persistent standoff property, version and half-open range with an explicit unit. Quotes, neighbouring text and digests help verify or propose relocation. The existing PDF extractor counts UTF-16 units and the OCR parser counts Unicode code points. A consumer must convert against the cited text and verify boundaries before use. Zoom, viewport pixels, a DOM ID and a tile URL cannot supply durable passage proof. [Addressability](resource-addressability.md) · [Web Annotation selector vocabulary](https://www.w3.org/TR/annotation-model/)

**Cardinality and editorial meaning.** Suppose two manuscript lines span a page break. One diplomatic transcription reproduces them in two Blocks, a second scholar transcribes the abbreviation differently, and an English translation renders both lines as one phrase. Record separate claims of transcription and translation using the same source regions. A critical edition may draw one clause from this manuscript and another from a printed witness. One grouped correspondence can name both witnesses and both editorial clauses with their roles and order. Expanding that group into every possible pair would falsely attribute each clause to both sources. A translator's supplied connective can carry an editorial explanation and an explicitly unaligned span. Equivalent-work identifiers or similar wording alone cannot establish any of these relationships.

The example below shows two independently reviewed alignments. Both use the manuscript. Only the critical edition also draws on the printed witness.

```mermaid
flowchart LR
 M["Manuscript · two line regions"] --> T["Translation correspondence"]
 T --> E["English translation · one phrase"]
 M --> C["Critical edition correspondence"]
 P["Printed witness · variant clause"] --> C
 C --> A["Critical edition · two clauses"]
 Q["Claim evidence"] -->|cites version| E
 Q -->|cites alignment revision| T
```

<a id="reconcile"></a>
## Re-extraction without losing the edition

1. **Capture and compare.** Pin the old source, accepted baseline extraction, edited counterpart revision and earlier alignments. Run extraction into a separate candidate against the chosen capture. When the source bytes or IIIF painting change, record a new witness and show that change separately from a new algorithm applied to the old witness.
2. **Show three readings.** Compare the old extraction, the editor's current reading and the new extraction. Group differences by affected passages. Distinguish a pure segmentation change, an OCR correction, a conflicting editorial reading and an unmapped region. Offer verified, ambiguous, historical, missing and access-restricted resolution outcomes. Repeated quotations can yield several candidates.
3. **Review by affected group.** The scholar may accept a new alignment while keeping a deliberate spelling, split an alignment, reject a match, or postpone a conflict. Preserve the previous revision, cited endpoints, actor, reason and run ID. Recheck the target revision before admission. A retry after interruption must recognise accepted groups. A concurrently edited group returns for review. Manual Save persists accepted native edits.
4. **Refresh dependent evidence.** Resolve current and historical citations independently. A moved and verified reference can reopen on the new reading while the original citation still identifies what the scholar consulted. When an index lacks a capture or the reader lacks permission, report coverage locally. Re-extraction, indexing and whole-document comparisons belong outside ordinary typing. [Document and geometry constraints](../constitution/engineering-requirements.md)

<a id="hosts"></a>
## Initial interface and shared capabilities

| Consumer | Ordinary operation | Responsibility that survives closing the view |
|---|---|---|
| Folio and general desktop | Pair a source viewer with the general Mutable editor. Select a source region or passage, choose a counterpart, open its correspondences, and inspect who last reviewed each. Provide ordinary page/Canvas navigation, keyboard-accessible region and passage lists, and an explicit return to the citation. | The desktop resolves references and chooses an available host. Acquisition retains originals and permissions. Closing a pane releases its viewer, tile or page renders, geometry and event subscriptions. |
| Flint | Open an editable counterpart on its own. Follow a passage to one or several source witnesses, choose an edition and return to the selection. | Document commands own edits, standoff annotations, Undo and manual Save. A correspondence resolver can answer with identity, proof and access status before any image viewer mounts. |
| Dossier, CARDex and Dialectic | Pin a Claim and its evidence, inspect a disputed reading, or cite the same source and translation in discussion. A reader can open a facsimile where available and inspect the evidence record when offline. | Dossier owns curated entries, CARDex exposes Claim authority and Dialectic retains attribution and disclosure scope. These owners cite resources and correspondence revisions directly. [Dossier](dossier.md) · [DCP](dialectic-collaboration.md) |
| MutaQL and workspace knowledge graph | Ask “Which Claims cite this Canvas through a reviewed translation?” Traverse Claim → evidence → passage → reviewed correspondence → source Canvas. Return one row per evidence–correspondence pair, with the edition and review state. Count distinct Claims separately. | An index projects authorised owner records. Show capture/run versions and coverage for unavailable sources. A live query may change after review. A saved Dossier result preserves its evaluation and cited versions. [Query and result model](../atlas/dossier/instruments.md) |

**Component choices for evaluation.** Reuse PDF.js for page rendering and text inspection, the existing OpenSeadragon adapter for IIIF deep zoom, LiteParse for born-digital structure candidates, and the existing native editor and desktop navigation. IIIF Presentation supplies the sequence of Canvases and painting annotations. The Image API serves pixels at a requested region and scale. Preserve the original Manifest and report unsupported features. Evaluate an established OCR engine such as Tesseract for missing machine text using representative languages, scans and layouts. Check reading order, region precision, editorial correction effort and alignment after reopening. A recognition score alone cannot select the engine. [PDF.js](https://mozilla.github.io/pdf.js/) · [OpenSeadragon IIIF](https://openseadragon.github.io/examples/tilesource-iiif/) · [IIIF Presentation](https://iiif.io/api/presentation/3.0/) · [IIIF Image](https://iiif.io/api/image/3.0/) · [Tesseract](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html)

**Preserved Folio designs.** Spread and Leaf Blocks express an authored composition, including meaningful recto/verso placement. Linked scrolling can synchronise compatible readers. Semantic drawers offer focused access to Gloss, mentions and Claim evidence. Spatial connections and marginalia can show a relation or place an authored note beside a passage. Preserve a marginal note's content, attribution and target when displayed in a list. Preserve authored placement when a scholar deliberately uses it to make an argument. The same research task should also work through source and text panes with explicit navigation and an evidence list. [Spread and linked navigation](../../FOLIO_SPREAD_BLOCK_IMPLEMENTATION_REPORT.md) · [Spatial standoff study](../../FOLIO_SPATIAL_STANDOFF_INVESTIGATION.md) · [Semantic reading designs](../../FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md)

<a id="verification"></a>
## Acceptance cases for future reconstruction

| Case | What to inspect |
|---|---|
| **FV01 · Close Folio** | Save a counterpart and accepted alignment, close all Folio views, then open the Claim in Dossier and the passage in Flint. Resolve the same source capture and region from each without starting Folio. Repeat offline with retained bytes and with only a Manifest. Distinguish those outcomes. |
| **FV02 · Many readings** | Use the two-witness critical edition and competing transcriptions above. Query from either side. Verify the grouped endpoints, translation language, gaps, role and reviewer. Count the Claim once even when two evidence paths reach it. |
| **FV03 · Change the evidence** | Re-extract a rotated page with a repeated sentence, a corrected OCR word and a later editorial split. Accept only the verified group, interrupt and retry. Change the source at the same URL. Inspect the old citation, current candidate, editor's correction, conflict and receipt. |
| **FV04 · Check fidelity and locality** | Compare a born-digital two-column PDF, an image-only page and a IIIF Canvas with OCR in a different unit. Include a non-BMP character. Check heading and footnote order, code-point conversion, crop/zoom round-trip and unresolved segments. With viewers closed, count extraction requests, credentialed tile reads and layout work during unrelated typing. |

These are proposed acceptance cases. Source inspection and earlier qualifications establish the current behaviours above. The Phase V directive approved this investigation. The ownership and interchange decisions remain open. [Approval record](../decisions/register.md#phase-v-authority) [Coverage](../progress/entity-coverage.md#folio) · [Review questions](../progress/open-questions.md#q43)

## Glossary

- [IIIF](../ontology/glossary.md#term-iiif) — The International Image Interoperability Framework. Its Presentation Manifest describes Canvases and their painted resources; the Folio proposal relates them to native pages and passages.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Facsimile](../ontology/glossary.md#term-facsimile) — An image of a source page.
- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
