# Folio Spatial Fidelity I · construction and evidence

**IMP-I-025 · [Corrected F1 passed](corrected-import.md) · [Human Approval III granted within Q1](acceptance.md).** [A/B closure and workspace manifest](construction.md) · [Authority](../folio-recovery-i/approval-iii-and-fidelity-i.smp) · [Q1](qualification.md) · [Assertions](../../semanticon/applications/folio/spatial-fidelity.proposal.xml) · [Caller map](../../semanticon/applications/folio/spatial-fidelity.alg.md) · [Semantex](../../semanticon/applications/folio/presentation.stx)

F1 precedes F2 at `ad5fca21772a6ff653a50b0b3b556bd1c3962b46` and `7c88e2aace7de82e7c42c0aa3ecbc7e19be4783f`. The first actual import at `c99c59e7e4ab5a9c094bd80062cdad2d2c03d04b` failed the ordering oracle. The corrected reader at `c13258c1c0d8c95ee3f9eedae41409c9e391b7e1` passed the prepared placement portion. A structural check of the gutter correction passed. [Supplementary authority](corrected-import-authority.smp) then permitted one additional import of the archived bytes. It restored the two columns in native order, with one extra wrapped line on the left. See the [paired captures, geometry and exact membership](corrected-import.md).

## F1 · actual import

[Recipe](../../chrysalis-i/qualification/folio-spatial-fidelity-i/letter.mjs) · [Selected PDF](evidence/Letter.pdf) · [Independent raster](evidence/source.png) · [Measurements and baselines](evidence/recipe.json) · [Mounted result](evidence/initial-import.jsonl) · [Unmodified saved publication](evidence/initial-import.ink)

![First unedited preview showing the column error](evidence/initial-import.png)

Both page widths were 550 CSS px for 480 pt. The table compares independent rendered ink bounds with DOM frame reservations, in source points after dividing by the sheet scale. Ink is the dark portion of the PDF.js raster at two samples per point. It excludes leading. The recipe reports typesetter origins, advances and baselines separately. The bold line actually advances 183.52 pt. The illustrative 180 pt measure was approximate.

| Page one | Source ink x, y, width, height | First reconstruction x, y, width, height |
| --- | --- | --- |
| Title | 36, 52.5, 390, 22 | 36, 43.99, 390.8, 36.25 |
| Left first | 36, 132, 183, 14 | 36, 125.99, 393.89, 24.16 including right first |
| Left second | 35, 196, 137.5, 14 | 35.2, 190.36, 367.5, 21.38 including right second |
| Right first | 294, 130.5, 135, 8.5 | Lost separate origin and smaller size |
| Right indented | 308.5, 194.5, 93.5, 11 | Lost distinct indentation |
| Right final two lines | 294, 290.5, 130, 27 | 294, 286.36, 130.3, 33.59 |

The source left ink gap was 50 pt and the right gap 55.5 pt. The two combined frames left one 40.21 pt reservation gap. The title retained 24 pt and the lower right paragraph retained 12 pt with a 16 pt line step. Bold and italic Properties survived. The first result read across each pair of columns, erasing the gutter and promoting adjacent smaller text to 16 pt. Correct word inventory alone fails Q1. Page two stayed separate. No automatic cross-page continuity was proved.

[Correction](../../chrysalis-i/host/folio-passages.mjs) detects a repeated common opening before assembling passages. [Structural regression](../../chrysalis-i/qualification/folio-spatial-fidelity-i/gutter.mjs) modelled only those merged memberships using the original composing measurements. It returned six ordered passages with origins 36, 36, 36, 294, 308 and 294. This is an isolated calculation with no parser or mounted pixels. Preserve the failed import as observed. The [subsequent same-byte picker result](corrected-import.md) resolves the outstanding question. No repeat Scry or A/B programme.

## F2 · known continuation

[Initial placement](evidence/initial.ink) · [Saved correction](evidence/Known.ink) · [Mounted addresses and costs](evidence/ranges.jsonl) · [Runner](../../chrysalis-i/qualification/folio-spatial-fidelity-i/browser.mjs)

![Prepared second occurrence after a local correction, before Undo](evidence/edited.png)

The prepared publication used the same source bytes with only T as its native text. Its two frames were created separately from the actual import. One continuous Flint flow owned the text. The italic Property crossed the cut and stopped at the end of the second name. The [log](evidence/ranges.jsonl) records distinct occurrence IDs, the single owner and Block, and a new epoch on cold Open.

| Observation | Shared scalar boundaries | Second name |
| --- | --- | --- |
| Initial and after Undo | 0, 43, 70 | [48,56) initially, excluding [0,8) |
| Prefix “New ” added | 0, 47, 74 | [52,60) |
| Manual Save then cold Open | 0, 47, 74 | [52,60) |

The six UTF-16 units preceding the second name represent five scalars. Zoom to 125% retained the occurrence. Appending “ The entry was dated in May.” grew the second frame from 18.328125 to 36.65625 CSS px. One visible frame received a child-list change. Page one was unmounted. The correction issued zero Desktop POST operations, with no Knowledge demand or automatic Save. Both edits left disk unchanged until manual Save. No new pages or stored cut changes. The prepared italic interval was clipped independently on both pages. A separate unbroken token with a supplementary letter and combining accent resolved preference 13 to 12, giving complete bounds 0, 12, 26.

An earlier prefix check returned 38. Updating the winning gap had shortened the search window. Fixing the two limits before the search restored the nearer 47. Intermediate runner failures involved an unclosed branch before launch, then a restored Desktop window and focus on reload. The final ranges-only runner reused the original bytes without reimporting. The active local play instance uses fresh identities. Choose Folio and open Known.ink. Launch credentials stay local.

## Compatibility, economics and reconciliation

[Compatibility](../../chrysalis-i/qualification/folio-spatial-fidelity-i/compatibility.mjs) evaluated the actual accepted reader at `45febb79a4e406a22a8b707c0e7cd401fb1c06f6` with the identical topology dependency. It accepted Workshop, preserved its whole placements under the new reader, and refused a consecutive slice pair in memory before fixture writing. Initial positive grapheme cuts are checked on preparation. Current shortening on Open is distinct. Collapsed placements have visible feedback. No migration, SDK, Core, schema, host-grant or storage change.

- **Preserved meaning.** One authored identity, one Flint writer, manual publication, separate relative original, conservative page splits, SQLite and existing ceilings. A matching string alone never identifies a selection.
- **Realised obligations.** P3 native emphasis and optional typography, P4 known recurrence and P5 shared preferences map to actual admission, style clipping, reader and writer paths in the [Algorithmica](../../semanticon/applications/folio/spatial-fidelity.alg.md). [PR1–PR3](../../semanticon/applications/folio/native-spatial-semantics.md) concern textual extent only.
- **Materialisation observations.** Reversible group thresholds, a two-em candidate opening, upper medians, generic family hints, a fixed eight-scalar radius, earlier ties and prior-grapheme fallback introduce no new normative threshold. One page's physical lines are derived for grouping and then assembled per supported region. Sorting is local. Item evidence expires in the isolated job. Native storage scales with text, placements and supported styles. Only the active page subscribes. One affected Block supplies grapheme context on text change. The reader queries visible intervals and style edges, with no document scans, persistence or layout measurements on that typing path.
- **Violation and recovery.** P1–P2 failed on the first measured page. The [corrected mounted import](corrected-import.md) restored ordered separation for this letter. Generalisation remains unqualified. No proposed architectural innovation or additional durable data.
- **Legibility.** Checked ownership, units, effect boundaries and release at the extraction, admission, page lifetime and selection callers. Text changes invalidate current capture. Geometry stays outside the writer. No new broad public signature. The [workspace and decision record](construction.md) identifies retained resources.

Complex gutters, tables, rotations, mixed scripts, drastic shortening, disjoint cross-frame selection, malformed-file combinations, stress, OCR and real automatic joins remain unqualified. No general quality threshold, source attribution, hidden anchor, annotation UI or pagination claim. C, B2, M, R and S remain separate.

## Glossary

[Frame](../../ontology/glossary.md#term-layout-frame) means one occurrence. [Scalar gaps](../../ontology/glossary.md#term-text-gap) count from one Block's start and ranges exclude the end. [PDF points](../../ontology/glossary.md#term-pdf-point) measure from the displayed page's top left.
