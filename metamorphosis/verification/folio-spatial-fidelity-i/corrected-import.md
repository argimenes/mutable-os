# Folio Spatial Fidelity I · corrected import

**F1 passed the remaining Q1 discriminator for this letter.** The actual picker produced a spanning title, two left passages, then three right passages in order. The first left paragraph wrapped, moving only the second left paragraph down by one line. The other column kept its position and indent. Recommend Human Approval III for IMP-I-025 within this evidence and the [earlier F2 and compatibility scope](review.md). Subsequent [Human Approval III](acceptance.md) accepts this scope.

## Input and procedure

[Supplementary authority](corrected-import-authority.smp#Q1-Corrected-Import) · [Unchanged oracle](qualification.md) · [Archived PDF](evidence/Letter.pdf) · [Recipe and measurements](evidence/recipe.json) · [Independent source raster](evidence/source.png) · [First failure](evidence/initial-import.png)

- Review `e249708ebe9e45ee93601f6fef3a32a86d8bc5ea` contained the product and browser runner at `c13258c1c0d8c95ee3f9eedae41409c9e391b7e1`. The only Chrysalis difference was the separate structural calculation in `gutter.mjs`. Reused the existing checkout, dependencies and Desktop build. No product change.
- Compared the archived 15,930 bytes directly against Git blob `69034a0bb2580340ae5d2617715aaf7fa0522f76` at the review revision before import. SHA-256 was `e33fd05976ec590a279166f2d1c8834cedf065f13976b36bfb507d5e7b6dd364`. The picker input and saved relative original matched byte for byte. The [saved publication](evidence/corrected/Letter.ink) refers to these same bytes at `Folio-35794cfa-c794-4dc0-9ca1-804d7fc39b78/original.pdf` within its Cabinet. Archive the bytes once.
- Ran the [picker journey](../../chrysalis-i/qualification/folio-spatial-fidelity-i/browser.mjs) with its import-only scope in a fresh disposable Cabinet. A temporary observation copy skipped source generation and known-placement setup. It captured both Leaves before Save on page one, linked navigation, stepped to page two, captured again, then used the original manual publication and assertions. The [record](evidence/corrected/mounted.jsonl) reports one import request. No retry. The temporary server and browser exited. No new running specimen.
- Chrome 159.0.8154.113 at 1480 × 960 displayed both 480 × 550 pt pages at 550 CSS pixels wide and 100% zoom. Stage positions in the log are screenshot pixels. Frame rectangles subtract the reading sheet origin and divide by 550/480. Frame size and leading are computed before that sheet zoom.

## Unedited comparison

![Page one showing the same letter in two ordered columns with local wrapping on the left](evidence/corrected/page-1.png)

![Page two showing the separate final passage on both Leaves](evidence/corrected/page-2.png)

All rectangles below give x, y, width and height in page points from top left. For a like-for-like comparison, read ink directly from the two paired captures using the same red-channel criterion below 180 as the independent raster. Use each Leaf's own origin, isolate rows and columns using the recipe and include the second bold line. Bounds end just beyond the last included pixel. Rounded screen samples differ slightly from the two-samples-per-point independent raster. The final column measures the actual DOM reservation including leading and growth.

| Region in native order | Original ink | Reading ink | Reading frame |
| --- | --- | --- | --- |
| Title | 35.6, 52.2, 390.1, 21.8 | 36.9, 53.1, 389.2, 21.8 | 36, 43.99, 390.8, 36.25 |
| Left first | 35.6, 131.6, 183.3, 14.8 | 36, 131.6, 112.6, 38.4 | 35.99, 125.99, 183.52, 48.33 |
| Left second | 34.7, 195.3, 137.9, 14.8 | 34.3, 218.9, 137.9, 14.8 | 35.2, 214.66, 137.18, 21.25 |
| Right first | 293.9, 129.9, 135.3, 8.7 | 294.3, 129.9, 135.3, 8.7 | 293.97, 126.37, 135.89, 17.59 |
| Right indented | 307.9, 193.6, 94.3, 11.3 | 308.3, 193.6, 94.3, 11.3 | 307.96, 190.36, 94.69, 17.59 |
| Right final | 293.9, 289.6, 130, 27.9 | 294.3, 288.7, 129.2, 27.9 | 293.97, 286.35, 130.30, 33.59 |
| Page two | 35.6, 66.2, 137.9, 11.3 | 36, 66.2, 137.9, 10.5 | 36, 62.37, 138.60, 17.59 |

The first left frame retained the 183.52 pt measure. “workshop” moved to a second line, expanding its 24.16 pt minimum to 48.33 pt. The italic frame therefore began at 214.66 instead of its recorded 190.51. The visible left ink gap stayed about 48.9 pt. Right ink gaps were 55.0 and 84.7 pt in Original, 55.0 and 83.8 pt in Reconstruction. Frame gaps were 40.34 pt left and 46.40 and 78.40 pt right. The left frames spanned x≈35.2–219.5 and the right x≈294.0–429.9, leaving about 74.5 pt between measures. Right indentation measured 13.99 pt. The lower right passage retained two lines at 16 pt leading. The extra left line neither erased a paragraph break nor displaced the right lane. This is local wrapping under P2 and D6. No numeric tolerance was added.

## Complete narrative and membership

The two pages contained six and one distinct whole frames respectively. Comparing ordered content edges, owner, native text IDs, frame IDs, visible passage IDs, scalar extents and exact strings gave seven matches, each once. The [mounted log](evidence/corrected/mounted.jsonl) contains each ID and displayed run. The [wire image](evidence/corrected/Letter.ink) contains the corresponding frame, Block, Property and Segment identities.

| Page | Text in order | Block-local extent | Presentation |
| --- | --- | --- | --- |
| 1 | A letter from the Florentine workshop | [0,37) | 24 pt bold |
| 1 | Pigments for the workshop | [0,25) | 16 pt bold |
| 1 | A study in silverpoint | [0,22) | 16 pt italic |
| 1 | The colours arrived at noon. | [0,28) | 12 pt |
| 1 | I opened the parcel. | [0,20) | 12 pt |
| 1 | Landucci noted the colours in his journal. | [0,42) | 12 pt |
| 2 | On 𐌰 Landucci added a date. | [0,27) | 12 pt |

Each of the first three has one native emphasis Property with one full-range Segment. The eight recipe lines map in order, with only the two lines of the final right paragraph sharing a passage. The page boundary stays split. Native membership is verifiable from the saved data. Extraction ordinals remain transient.

## Disposition

The first [row-interleaving failure](evidence/initial-import.jsonl) remains in the record. This corrected observation resolves that case only. The opening over two em recurring across progressing rows remains provisional. [Spatial meaning](../../semanticon/applications/folio/native-spatial-semantics.md) remains distinct from detection. No new normative assumptions. The earlier eight-scalar word preference stands unchanged.

No automatic cross-page join was demonstrated. The prepared F2 continuation and old-reader refusal retain their prior scope without reruns. No general extraction, table, complex gutter, rotation, unsupported order, migration, source correspondence or pagination claim. After independent acceptance and explicit consolidation authority, verify exact tips, reachability, active sessions, unique work and Cabinet safety under the [existing manifest](construction.md) before retirement. Keep C separately gated.

## Glossary

[PDF points](../../ontology/glossary.md#term-pdf-point) are source-page units. A [frame](../../ontology/glossary.md#term-layout-frame) reserves a placed occurrence. [Scalar gaps](../../ontology/glossary.md#term-text-gap) count Unicode scalars from one Block's start. A [Property](../../ontology/glossary.md#term-property) here identifies a native emphasis range.
