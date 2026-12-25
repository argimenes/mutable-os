# Spatial Fidelity I · Algorithmica and caller map

**IMP-I-025 · [accepted within Q1](../../../verification/folio-spatial-fidelity-i/acceptance.md).** [Decision ledger](../../../verification/folio-spatial-fidelity-i/README.md) · [Approved assertions](spatial-fidelity.proposal.xml) · [Semantex](presentation.stx) · [Current caller](behaviour.alg.md) · [Documentary comparison](../../../verification/folio-spatial-fidelity-i/comparison.md). The [dispositions](../../../verification/folio-recovery-i/approval-iii-and-fidelity-i.smp) approve P1–P4 and refine P5. [Construction evidence](../../../verification/folio-spatial-fidelity-i/review.md) bounds qualification.

## F1 · Restore source structure before projecting it

**P1 · Import.** The existing selected-file job owns page observations until preview construction. Reuse the parser's ordered groups, text items, font observations and boxes. Treat page-local ordinal as identity only within this extraction. Start with the first-claim and unclaimed-item conservation rule in [H1](../../../verification/folio-spatial-fidelity-i/history.alg.md). A unique enclosing table is evidence for review, insufficient for assigning a cell. Keep unmatched ink accessible with an order warning. Preserve admitted figures separately. Do not introduce an alternative extractor.

~~~algorithmica
reconstruct(page) → ordered passages, figures, placements, diagnostics
  preserve original item order and parser membership before any sorting
  separate supported reading regions before grouping lines within them
  for each region in supported reading order
    assemble physical lines from compatible vertical positions within the region
    split at explicit paragraph breaks, exceptional spacing or heading transitions
    merge fragments only under consistent logical and typographic evidence
    compose each passage through one scalar cursor
    retain a temporary account of observed intervals and synthetic separators
    derive initial measures from contributing ink, then emit one native child per passage
  compare item ownership, emitted intervals and reading order independently
  return candidate or explain incomplete recovery before publication
~~~

**Reversible initial heuristics.** For ordinary horizontal prose in a single supported lane, trial the exact [H2](../../../verification/folio-spatial-fidelity-i/history.alg.md#h2--separate-physical-lines-from-logical-chunks) top and chunk rules, including upper medians, 2 pt / 0.48 size, 1.65 size and 1 pt heading change, as a reversible starting policy only. Preserve stronger explicit boundaries. Do not join two separate parser paragraphs on the H1 numeric test alone. Require shared ordered paragraph evidence as well as compatible lines and no contradictory break. If evidence conflicts, split and explain. Across pages require an explicit continuous ordered paragraph from a trusted producer with complete, nonoverlapping membership and supported continuation wording. A/B's parser groups alone cannot supply that proof. No new tagging assumption or join dialogue.

Preserve delivered Unicode and printed hyphens. Propose no new NFC, compatibility, ligature or discretionary deletion step. Keep interior supplied whitespace. At a boundary, retain supplied separating whitespace as one separator where needed. Suppress synthetic space after a line-final printed hyphen before a letter within an established paragraph. For same-line pieces lacking a separator, propose H3's gap below 0.12 of incoming size as an adjacency hint only within a known text run. Otherwise insert one space between separated words and account for it. Uncertain script, direction, missing font metrics or fragment order warrants a diagnostic and conservative grouping. Check emitted extents after any trimming. A normalised parser string cannot be reversed by guessing.

**P2 · Placement.** Keep source top-left point coordinates. Compute the ink union, median size and line step from observed rows. For one line use measured height as the available vertical reservation and the existing reading fallback if metrics are unavailable. Preserve measured height as a minimum. Propose the H4 family hints and centred-heading test (12 pt at source scale) only for supported horizontal headings. Measure a paragraph's line measure from the observed lane and its contributing lines. A short last line does not establish a narrow column. Use the ink width when no better measure is supported. Missing observations remain explicitly approximate.

~~~algorithmica
project(page, availableWidth, zoom) → local reading surface
  scale := fitted sheet content width in CSS pixels / source width in points × zoom
  apply this scale once to sheet, origins, widths, minimum heights, size and leading
  keep appearance padding outside the coordinate plane
  form bands from supported spanning separators and common reading regions
  for each band, place independent lanes at observed horizontal intervals
    preserve x relative to the lane origin and the actual usable frame width
    reserve positive source gaps from preceding occupied bottom in that lane
    grow each frame to its natural current text height when necessary
  place subsequent bands below the deepest occupied lane, preserving positive gaps
  allow scroll through the full resulting height
~~~

Use recurring disjoint horizontal extents with a supported gutter and compatible reading order to justify parallel lanes. A spanning heading can bound a band. Maintain maximum bottom within each lane, unlike H6's last-bottom shortcut. Never sort the canonical narrative by global y. Centre-crossing, a single short line or two disjoint labels cannot establish a column count. A lone coherent region needs no gutter. An uncertain sidebar, overlay, rotated group or inconsistent order falls back **locally** to readable ordered flow with a warning. Do not flatten a confirmed neighbouring band. Use natural wrapping inside the measure. Treat substantial displacement that destroys grouping, overlap obscuring authored ink or inaccessible content as significant. No inferred numerical failure threshold. Do not solve divergence by shrinking to illegibility or repaginating.

**P3 · Representation decision.** Existing frame boxes are sufficient to trial positioning. To reproduce typography on Open, use optional per-frame numeric point size and leading, generic family and text alignment in typed Folio provider data. Derive lane geometry transiently from the same ordered placements where unambiguous. Avoid a second persisted lane graph. For independently identifiable bold/italic runs, use the existing native range styles with value true, distinct IDs and current half-open anchors. Use reliable font metadata, with explicit weight/style indicators where available. Ambiguous names and inferred heading prominence remain presentation hints. No imported semantic heading, caption link, Gloss or invented font taxonomy. Adjacent equal-looking spans do not by themselves justify merging independent Properties. Plain A/B files without these hints keep their existing reading. Neither old source extraction nor migration on Open.

[Extraction](../../../chrysalis-i/host/folio-extract.mjs) delegates to [recoverPassages](../../../chrysalis-i/host/folio-passages.mjs). Within ordinary horizontal material, trial a gap over twice the row size recurring on two progressing rows. Use the midpoint of the common opening. Partition the original memberships on either side in reading order, flushing at spans. Table and uncertain direction observations bound inference. This is a local two-lane heuristic. Competitive gutters or complex scripts remain uncertain. The original remains visible. [Supplementary approval](../../../verification/folio-spatial-fidelity-i/corrected-import-authority.smp#Dispositions) retains this trial and the P5 search policy. [Measured placement](../../../verification/folio-spatial-fidelity-i/corrected-import.md) records the extra left line and preserved gutter. [Publication](../../../chrysalis-i/host/folio-document.mjs) writes one native emphasis Property and Segment per supported run. No second text store.

[Projection](../../../chrysalis-i/mutable/providers/folio-layout.mjs) forms vertical runs and admits parallel flow only for repeated disjoint extents with overlapping vertical spans. A larger overhanging title separates a band. Readable ordered flow takes over on uncertain overlap. One sheet zoom scales source points. Native flex layout absorbs growth. Live wrapping does not update stored boxes. Whole pages without size hints retain A/B relative insets.

## F2 · One logical passage, several occurrences

**P4 · Representation separate from inference.** Keep one owned TextBlock. Each identified placement names that Block under the same owner and reconstruction Leaf. The representation for a known continuation is an ordered series of frame IDs with one preferred internal scalar gap per shared cut. Start at zero and give the last frame the live remainder. Never store the next start independently, copy a paragraph, index a second Mention or give a viewport a writer. An existing whole frame is the degenerate case with no cut. Validate unique page/frame identities, membership and ordering against the **logical sequence** of children. Consecutive placements for one child may cross a page. Reject noncontiguous recurrence, missing targets and ambiguous ownership for this increment. Validate complete, positive ordered spans at initial admission of nonempty text. [Admission](../../../chrysalis-i/extensions/folio-profile.mjs) keeps version 1. Use range whole without a cut or consecutive slice placements with a positive increasing cut on every nonfinal placement. Only the last slice omits it. [Old-reader refusal](../../../chrysalis-i/qualification/folio-spatial-fidelity-i/compatibility.mjs) preceded fixture writing. No migration.

**P5 · Display only.** [displayCuts](../../../chrysalis-i/extensions/folio-cuts.mjs) computes complete grapheme gaps in current Block scalar coordinates. Reserve one grapheme per remaining placement while possible. Prefer an existing break after whitespace or a printed hyphen. Trial the closest such gap within eight scalars of the stored preference, earlier on ties. Otherwise use the preceding complete gap constrained by adjacent cuts. Very short text can leave empty trailing placements. Identify those visibly. Never save resolved positions. The rule can move a word or divide it between complete characters. It promises no persistent attachment.

[The mounted caller](../../../chrysalis-i/mutable/providers/folio-spread.mjs) groups visible occurrences by Block, resolves on mount and splice publication, clips styles via editor intersections, and replaces runs only on changed text or visible style signature. A page lifetime and live epoch guard selection. DOM prefixes traverse all nested runs. The preview uses the selected wire image and its local emphasis index.

~~~algorithmica
resolve(block, orderedPreferences, currentLease) → transient intervals or affected failure
  require admitted owner, epoch, Block and ordered placements
  boundaries := [0, ...resolveSharedCuts(currentText, preferences), editor.length]
  reject reversed, ambiguous or partial-grapheme coverage
  intervals := successive half-open pairs
  verify concatenation by construction from shared endpoints
  show each safe occurrence via editor.readRange(start,end)
  intersect active native styles, clipping each to [start,end)
  partition at style edges, with one text child per run and no duplicated text
~~~

A cut is a display coordinate, never an edit anchor. A change wholly before a cut may change which words appear on each page. **Alternative** if a specific passage must stay at the page break, a live delta can shift later gaps by inserted minus removed scalars. Insertion exactly at a gap needs affinity, deletion across it needs a surviving-boundary policy. A subscriber cannot guarantee those decisions across a closed Folio, structural replacement, Undo and Save. A persistent anchored cut would require authorial decisions about ownership, writer participation, affinity, conflict and removal. Do not silently reuse a range Property, invent an anchor service or persistent edit log, or claim an SDK addition is necessary for the display-only case.

**Selection.** Resolve one current reconstruction sheet under its occurrence generation. Reject stale, mixed, ambiguous or partial-grapheme endpoints. For each intersected run aggregate UTF-16 prefixes across spans, convert relative to the frame's start using `editor.scalarAt(editor.unitAt(start) + prefix)` and validate complete graphemes against the current Block. Require displayed slice equality, ordered coverage and the same live frame identity. Merge only touching, ordered intervals of the same Block. Preserve separate ranges for disjoint content, reject visual traversal that contradicts canonical order. A page-two selection at local [5,13) in a frame starting at 43 addresses [48,56). It cannot name the first equal word on page one. Copy and passage cue remain reading operations. Edit in Flint passes only the current key and requires reselection.

## Lifetime and work

| Trigger and responsible caller | Residency and cost | Failure and release |
| --- | --- | --- |
| Selected local PDF → existing isolated job → preview | Page-local groups and item-to-interval account live only during import. Sort within supported regions, O(n log n) typical sorting for n items plus text length. Avoid repeated table scans by declining uncertain inference. Reuse approved one-job, 32 MiB input, 200 pages, 16 million rendered pixels/page, 64 MiB figures and 120 s limits. | Report omissions before explicit Save. Release transient item records after candidate checks. Discard/cancel retires preview. |
| Manual first Save → A/B Open | One native text per child, O(frames + emphasis runs + cuts) proposed descriptors. Relative media files remain separate. No extra network request, SQLite change, evidence snapshot or new service. | Preserve existing refusal, uncertainty, index warning and reopen handling. No automatic old-file rewrite. |
| Reader mount or page turn | Build placement index by identity at admission, rebuild only on affected membership changes. Resolve demanded slices under the live lease. A grapheme pass may require the affected Block, including context outside a slice. | Page release removes observers and captures. Missing placements retain native access through Flint. |
| Flint edit → published editor delta → reader | Apply single or paired splice invalidations in order before presentation. Invalidate cuts on that Block, refresh only affected mounted slices and actual flow dependants. For Property-only changes refresh affected intersecting style runs. Revalidate the same way on Undo. | Clear stale cue before reuse. If current addresses cannot be proven withdraw affected capture, retain visible safe text and original. No whole-publication pass per keystroke. |
| Resize, zoom, fold, scroll, close | Use ordinary flow. Reuse valid occurrence geometry, batch necessary invalidated reads before writes. No per-scroll measurement of native text. | No Knowledge demand from geometry. Close releases the live projection. No implicit Save. |

[The authorised witness](../../../verification/folio-spatial-fidelity-i/qualification.md) confers no acceptance.

## Glossary

[Scalar gaps](../../../ontology/glossary.md#term-text-gap) count from the beginning of the current Block. A [grapheme](../../../ontology/glossary.md#term-grapheme) can span several scalars. A [viewport](../../../ontology/glossary.md#term-viewport) here means the visible slice of one Block at one placement. [PDF points](../../../ontology/glossary.md#term-pdf-point) measure the source page from top left.
