# What the historical Folio reconstructed

[Semantic observations](history.xml) · [Contemporary comparison](comparison.md) · [Review](README.md)

**Historical Algorithmica only.** All source locators below refer to Mutable revision `0638e3e20d3d0059bd2e7da9347b388e75ccf68d`. The rules describe those callers, including their exceptions and failure modes. No historical program was run. Pseudocode names the operations needed to reproduce the decisions. None of the constants is a new acceptance threshold.

## H1 · Recover membership before composing prose

**Input.** [Folio I](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/import.mjs#L46-L92) checked the corpus PDF digest after a local read or missing-file fetch. It rejected page errors. LiteParse 2.21.3 ran without OCR, requesting layout blocks, images, vector graphics, text metadata, structure tree, tiny text and headers/footers, with Markdown output and 96 dpi raster settings. Geometry came from the PDFium viewport in top-left PDF points, right and down positive. Image extraction DPI does not change those units. Bytes were written under digest-plus-format names and indexed by image name.

**Working identities.** [Page construction](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L274-L386) chooses an optional supplied Document ID or `folio-` plus the first 20 hex digits of the PDF digest. Append `-pN` for one-based source page N, `-bG-K` for the zero-based first contributing group and its zero-based chunk. The group ordinal is taken before merging. A source item is identified by its zero-based position in that page's parser array. Keep this identity through sorting. Repeated wording never deduplicates two items. Snapshot text, rectangle, font name/size/weight, rotation and MCID if present, original blocks, structure tree and vectors. Retain separate binding and image lists.

~~~algorithmica
assign(page) → groups in parser order                     // H1
  claimed := empty set
  for each parser block G, including figures, rules and tables
    initialise group(G, ordinal, members=[], recovered=[])
    for i in G.textItemIndices in supply order
      refuse a missing item
      if i unseen, append i and mark it claimed
  for each remaining i in page order
    candidates := table groups whose rectangle expanded by 1 point
                  on each edge includes centre(item[i]), edges included
    if exactly one, append i to its members and recovered
    else append a fresh unclassified group with sole member i, recovered i
  fold groups in order, comparing only to last emitted group
    append to it when continues(last, next), else start another group
  return folded groups
~~~

[Membership and continuation](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L52-L158) require *both* groups to be paragraphs. Use the previous last and incoming first member **before** geometry sorting. Missing members prevent a join. The two block left edges must differ by less than 3 pt. The incoming top minus the last top must be strictly between 0.65 and 1.6 times incoming font size. Font sizes must differ by less than 1 pt. Previous trimmed text must not end in a full stop, exclamation mark, question mark or colon. Append members, recovered indices and group ordinals. Concatenate parser readings with one space, retaining the first group's box. This checks neighbouring groups on one page. It never infers a cross-page identity. Missing paragraph geometry has no general recovery branch.

[Non-text evidence](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L386-L455) is orthogonal to the ink pass. Count table headers and flattened row cells, including how many supplied any item indices. Preserve table text through member items, without adding a second grid transcription. Snapshot vector lines and shapes and count structure roots. Copy a classified rule's box to page rules. Match a figure ID to the page's pending images, append an Image Block named from page ID and image ID, and consume it once. Keep its box, rotation, name and ID in evidence. The legacy width hint is round(width × 4/3) CSS px. The frame itself stays in points. Append unmatched images last before furniture ordering. Counting shapes never reconstructs a vector diagram.

## H2 · Separate physical lines from logical chunks

[Lines](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L14-L50) and [chunking](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L445-L489) run **within** a folded group. Remove whitespace-only members and count them. Skip a group without ink. The upper median is the sorted element at floor(count / 2), including for even populations.

~~~algorithmica
chunk(group) → ordered nonempty lists of lines            // H2
  stable sort a copy of ink by (top, left)
  start a new line for the first member or when
    item.top − currentLine.firstTop > max(2 pt, 0.48 × item.fontSize)
  sort members of each line by left
  for line in that order
    size := upperMedian(line.memberSizes)
    split before first line or if line.top − preceding.top > 1.65 × size
      or if heading and abs(preceding.first.fontSize − size) > 1 pt
    append line to current chunk
~~~

The apparent baseline test uses top y, anchored to the first item of the line. No fitted baseline, gutter detector or universal column analysis exists here. A parser group spanning two columns may interleave them. The prose predicate above discourages a cross-column join. The later lane algorithm handles display independently.

## H3 · Compose scalars, separators and Properties together

[Composition](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L159-L268) starts at zero for each chunk. Let `emit(s)` append s and advance the cursor by its Unicode scalar count. Raw below means trimmed extracted text. The original untrimmed item remains in the source snapshot.

~~~algorithmica
compose(chunk, region, retainHyphens) → text, joins, mappings, properties
  for each line then each member left to right
    skip blank raw
    value := NFC(expand ﬀ, ﬁ, ﬂ, ﬃ, ﬄ to ff, fi, fl, ffi, ffl in raw)
    next := trimmed first item on next line within this chunk, if any
    left := trailing Unicode letters immediately before final ASCII hyphen in value
    right := initial lowercase Unicode letters in next
    if removal allowed and line-final and both parts exist
       and region.parserReading contains exact concatenation(left,right)
      delete only the final ASCII hyphen
    adjacent := has left neighbour on this line and
                item.left − neighbour.right < 0.12 × item.fontSize
    if cursor > 0 and preceding mapping allows space and not adjacent
      record cursor in joins, then emit one ordinary space
    start := cursor
    emit(value)
    noSpaceAfter := line-final AND (raw ends in ASCII hyphen OR U+2010)
                    AND next begins with a Unicode letter
    record item index, [start,cursor), noSpaceAfter and, when different
      from the original item string, the emitted value
    if cursor > start, attach source and style Properties over [start,cursor−1] inclusive
~~~

The separator decision uses the **previous** mapping. Suppression at a printed line-end hyphen is independent of whether the hyphen was removed. Normalisation may contract, expand or remove characters. Only the resulting span maps to the item. There is no per-glyph inverse. The legacy Property value `pN-iI` names the page and item. Prefix it with the Block ID for its Property ID. Add `style/bold` for weight ≥600 or font name containing bold or medi, and `style/italics` for italic, obli or ital, case insensitive. Use independently prefixed IDs. No source Property owns an inserted space.

[Bindings](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L490-L527) keep first group, contributing groups, part, line item arrays, inserted gaps, mappings and recovered indices for this Block. [The import check](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/import.mjs#L92-L139) equates sorted mapped indices to nonblank indices, checks each emitted substring and inclusive Property end, then requires exactly one source or synthetic origin per scalar. Compressed evidence and native text are stored separately. This cannot detect a misread glyph upstream.

### JOSS · a real trace

In [corner.source.json.gz](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/generated/corner.source.json.gz), find `pages[0]` and the binding for `folio-0569cd3d34fd1dcab25b-p1-b12-0`. Compare the matching [native Block](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/generated/corner.ink) and [investigation](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_SPATIAL_STANDOFF_INVESTIGATION.md#L59-L75). Source digest `0569cd3d34fd1dcab25b8e39a6c1052280dfc2e71c51b9ae9d80724426fbe5aa`. The first three line arrays are [10], [12,13,14], [20,21].

| Origin | Emitted scalar gaps | Inclusive source-run | Meaning |
| --- | --- | --- | --- |
| p1-i10 | [0,86) | 0…85 | Whole box (166.51, 258.57, 386.26, 10.51) pt, even for a word within it |
| Synthetic | [86,87) | none | Next item starts at 87 |
| p1-i12 and p1-i13 | [87,114), [115,139) | 87…113, 115…138 | Spaces inserted at 114 and 139 |
| p1-i14 | [140,173) | 140…172 | Original ends in “pro-”, emitted suffix “pro”, noSpaceAfter true |
| p1-i20 | [173,228) | 173…227 | “jection…” follows at exactly 173. Two item boxes underlie one word. |

[The trace consumer](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/viewer.jsx#L187-L231) loads verified evidence on demand. It checks the same selection and page after loading, then the current scalar substring. Intersect live nondeleted runs using inclusive end ≥ selection start and start < selection end. Resolve page N at array N−1 and item I. Return whole boxes rounded to tenths or report no surviving range. Rebased anchors and matching words alone cannot attest to an edited transcription.

## H4 · Turn each chunk into an initial frame

[Frame construction](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/reconstruct.mjs#L471-L535) encloses member boxes by min left/top and max right/bottom. Size is the upper median member size. Leading is the upper median successive line step or 1.13 × size when absent or zero, floored at size. Round text frame coordinates, size and leading to hundredths of a point. Keep physical line count. First font name containing sans selects sans-serif, otherwise mono or typewriter selects monospace, else serif. Centre only parser headings whose box centre is less than 12 pt from page centre. Otherwise left align. A case-insensitive initial Figure, Fig. or Table followed by whitespace, digits and colon or full stop marks a caption. Preserve other block kinds. Stable-partition children with top >92% of page height to the end. This changes continuous reading order independently of physical location.

[Folio I display](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/viewer.jsx#L62-L122) positions each child at x,y with width +0.8 in CSS units, font size, leading, family and alignment. One-line text uses nowrap. Images get the frame height. Partition current text at 0, length, undeleted bold/italic/Gloss starts and inclusive ends +1, then apply active styles and resolved Gloss per interval. Source runs serve trace, independently of painting.

[Recorded import counts](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/evidence/import.json) show 67/67 mapped items for corner, 942/942 for style and 3,466/3,466 for BERT. The latter two recovered 407 and 390 members respectively, yet **zero** of 342 and 366 reported cells had item links. One BERT item remained unclassified. Total mapping is compatible with a wrong table.

Continue to [H5–H8 · publication, viewports and selection](viewports.alg.md).

## Glossary

A [PDF point](../../ontology/glossary.md#term-pdf-point) is 1/72 inch. A [source run](../../ontology/glossary.md#term-source-run) ties a native interval to one observed item. A [frame](../../ontology/glossary.md#term-layout-frame) places a manifestation. A [scalar gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from the current Block start.
