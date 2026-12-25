# From a page tree to viewports on logical text

[H1–H4 · import](history.alg.md) · [Assertions](history.xml) · [Review](README.md)

Historical Algorithmica at `0638e3e20d3d0059bd2e7da9347b388e75ccf68d`. The numbers below belong to those sources. The witnesses are archived observations.

## H5 · Folio II rebuilt a particular corpus

[Input and ownership](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/import.mjs#L73-L147). Verify the decompressed JSON evidence digest against I's Document metadata and the PDF against its pinned digest. Read the old page children in order. Map each by ID to its binding and line arrays. Give the new publication the I ID plus `-ii`. Move narrative and pictures to ordered direct children. Put page metadata and frame lists on the publication. A [separate Spread](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/import.mjs#L438-L471) bound the source and reading Leaves by pagination, initially collapsed on the left. This arrangement was superseded in A/B.

[Pictures and diagnostics](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/import.mjs#L131-L228). Ordinary raster children retain metadata outside the moved layout. Only for BERT, three page-three label Blocks (b0 parts 0 and 1, b1 part 0) become accessible labels of one picture, with b2 part 0 as the reviewed caption. Crop (72,60,456,186) pt from a 96 dpi rendering at (96,80,608,248) px. No automatic figure detection follows. Table chunks become reading text with diagnostics. Flag other captions or top >0.88 page height as unverified associations.

[Recomposition](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/import.mjs#L229-L319). Ordinarily one row group per binding. In BERT p1-b15-0 split before the first row whose first item starts “In this paper”, only for a positive row index. For each resulting group, reset the cursor, walk flattened line membership, skip missing mappings, insert one space for a positive old interval gap and take mapped normalisation or original item text. Restore a final ASCII hyphen suppressed in I if the right-trimmed source ended in it. Record the ambiguity. Regenerate styles at the new offsets. Bold matches bold/demibold in font name or heading weight ≥650. Italics match italic/oblique. For a caption item starting with the capitalised printed Figure/Fig./Table number and colon or period, restrict a matching style to that prefix. Keep x and width, replace y with first row's first item top and height with max(first height, last row's first item bottom − that top). Update line count. Use `-ii` for copied IDs and `-part1` for the second group.

~~~algorithmica
place(group) → one new placement, optionally one new child     // H5
  pinned BERT, first group of p1-b15-0 → reuse p1-b14-0
  pinned BERT, first group of p2-b0-0  → reuse p1-b15-0 part 1
  otherwise append logical child once and begin at zero
  on reuse
    if prior ends "espe-" and incoming begins "cially", remove that hyphen
    append no separator for that repair or prior final "-", else append one space
    start := current scalar length of surviving text
    append incoming text and shift its style starts and inclusive ends by start
    set last frame of surviving ID to end at start
  append frame naming surviving ID with start and open end
~~~

[The two decisions](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/import.mjs#L320-L401) were source-specific. The separator belongs to the preceding slice. For each text child the importer checked consecutive starts from zero, ordered ends at most length, final coverage through length, valid style bounds and absence of live source runs. [Word, order and caption checks](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/import.mjs#L403-L437) supplement that structural check. The earlier evidence path survives, without a rebuilt live item map.

### Two joins, different meanings

Read [bert.ink](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/generated/bert.ink) under `document.blocks[0].properties.metadata.folio.pages`. Filter frames by child ID and count scalars in the child's single inline text. PDF digest `987545ffb087f1ece898142c403a516baeabeb70ce19089397fac6f7db12c3d4`. The ID prefix is `folio-987545ffb087f1ece898-`.

| Surviving ID suffix | Stored slices at import, final end resolved | What was reviewed |
| --- | --- | --- |
| p1-b14-0-ii | p1 [0,92), p1 [92,733) | Same page, “espe” then “cially” without the printed hyphen |
| p1-b15-0-ii-part1 | p1 [0,465), p2 [465,882) | Right column (306.52,633.57,219.57,131.75) pt then left (71.25,66.32,219.03,118.20) pt, “masked ” then “word” |

[Recorded results](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/evidence/import.json) count two multi-frame Blocks among 370 BERT text Blocks and zero live source runs. [The II report](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_SPREAD_BLOCK_IMPLEMENTATION_REPORT.md#L19-L41) and [editing evidence](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_SPREAD_BLOCK_IMPLEMENTATION_REPORT.md#L58-L64) concern that publication. They do not establish automatic cross-page discovery.

## H6 · Project bands without changing authorship

[Band construction](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/leaves.jsx#L334-L383) takes the chosen page's frames and positive-width rules, giving rules height at least 0.7. Define middle = page width / 2.

~~~algorithmica
bands(page) → ordered groups of left and right lanes
  sort by (top, left)
  for each frame
    wide := left < middle AND right > middle
    if wide or no open group, start group at frame.top
    append to right only if not wide and left ≥ middle, otherwise left
    if wide, close group immediately
  bottom := 0
  for each group
    group.gap := max(0, group.top − bottom)
    bottom := max(bottom, all member bottoms)
    for each lane independently
      end := group.top
      for each member in that lane
        gap := max(0, member.top − end)
        end := member.bottom
~~~

[Placement](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/leaves.jsx#L449-L542), [sheet](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/leaves.jsx#L639-L665) and [CSS](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/viewer.css#L78-L94) use a sheet of page width and minimum page height, band padding and two half-width tracks. Place at x minus side × half page width, margin-top = lane gap, width = observed width +1, minimum height = observed height. Apply family, size (default 12), leading (default 14) and alignment. A wide member starts in the first track and can extend across it. Normal flow permits vertical growth. The next band waits for the deeper lane. This is neither a reading-order classifier nor a safe solution to asymmetric, nested or overlapping regions. The previous lane bottom can even regress for nested boxes.

Require the publication ID expected by the Leaf. Show rules separately, images by admitted resource with optional labels, and a missing-content notice when the target fails. [Text projection](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/leaves.jsx#L542-L635) reads the current scalar array. Plain II clamps each supplied cut to length, defaults start to zero and absent end to current length. A final frame therefore receives the remainder. For overlapping live Properties, resolve linked annotations, clip starts and inclusive ends +1 to the slice, sort unique cuts, paint each nonempty run under active Entity, highlight, Gloss, bold and italic states. Each span has one text child. Register each mounted occurrence independently with content key and actual slice start when the interaction adapter is present.

## H7 · III changed the meaning of a cut after editing

[Adapter](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L468-L486) and [break selection](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/ranges.mjs#L14-L56). Resolve zero to zero and absent to current scalar length. For any other preferred gap walk graphemes from the start, accumulating scalar lengths. Track nearest completed grapheme end, and separately nearest end within 32 scalars whose grapheme contains whitespace, ASCII hyphen or U+2010. Update only for strictly closer distances, retaining the first tie. Stop after passing preferred +32. Prefer the second candidate when present, otherwise the first, with zero for no completions. Adjacent slices resolve a shared preference against the same current text. This can move a break even without an edit. It does not track the original passage across arbitrary edits. [Archived cases](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/ranges.test.mjs#L13-L47) check particular strings and monotone cuts.

[Lookup](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/ranges.mjs#L57-L112) indexes Block → ordered (page, descriptor) pairs without reading text. Test half-open overlap with unresolved final end treated as infinity. Read canonical text at most once per query if a preferred cut is needed. [Membership](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L247-L256) and [unplaced notice](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L916-L925) keep children without a location accessible in Flint. Neither cutting nor lookup allocates a page for a new child.

~~~algorithmica
capture(selection) → snapshots in mounted sheet order or no selection
  require noncollapsed endpoints within ink on the same sheet
  for each intersected ink node, clip DOM range to that occurrence
    require live node key for its frame target
    count prefix and selected lengths in UTF-16, skip empty intersection
    require both offsets at complete grapheme boundaries of displayed text
    translate each prefix to scalar count and add resolved frame start
    capture native range, merge only if prior key matches and prior.end = start
  return ranges, visible browser wording and first anchor when nonempty
~~~

[Capture](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/ranges.mjs#L114-L189) throws for missing keys and partial graphemes. It trusts mounted ink and the native snapshot route. Visible wording can cross frames. [Decoration projection](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/geometry.jsx#L22-L112) intersects each scalar interval with the occurrence, walks span lengths from the frame start, converts only intersecting offsets to DOM UTF-16, reads client rectangles, subtracts frame origin and divides by zoom. Identical clipped intervals can share rectangles during that pass, retaining independent fills and keys. [Dirty occurrences](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/geometry.jsx#L140-L248) are read before overlays are published. [Subscriptions](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/geometry.jsx#L252-L327) distinguish scroll, font, resize, revision, decoration changes and removal. These historical interactions do not grant modern Folio an authoring port.

## H8 · Which III path produced the file?

- [Known fixtures](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/import.mjs#L129-L212) verify source identity and reuse II page descriptors and children, including reviewed joins. Reviewed image crop scale is dpi/72, default 192 dpi with 72–384 allowed. They do not rediscover the BERT continuation.
- [Unseen fixtures and desktop](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/server/folio-publication.mjs#L18-L107) reject empty, incomplete or page-error results, register images, invoke H1–H4 with retainHyphens true and optional Document ID, and flatten children. Every frame starts at zero. Table frames become reading-text. Preserve page rules and frame typography. Resolve image identity via the temporary evidence, strip text metadata and filter out spatial/source-run while keeping style Properties. Return children, pages and metrics. Caption counts and footnote candidates (top >80% and size <9) are diagnostics. The intermediate item map never becomes a complete published alignment.
- [Native assembly](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/server/folio-publication.mjs#L113-L199) combines the publication, Spread, Leaves and page metadata in one Document, assigns placement IDs and re-decodes the envelope. [Desktop route](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/server/folio-router.mjs#L157-L189) supplies an ID, a single parser worker, 120 s parse timeout and page policy, converts images to managed PNGs, stores the original and checks the 20 MiB wire limit before returning the candidate. These are historical authorities and budgets.
- [Five unseen samples](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md#L45-L57) and [recorded results](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/evidence/import.json) distinguish item counts from visual accuracy. The chronicle retained table wording but lost the grid. Sample sheets grew taller. [The report's limits](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md#L91-L94) still matter.

## Glossary

A [viewport](../../ontology/glossary.md#term-viewport) here shows a slice of one Block. A [grapheme](../../ontology/glossary.md#term-grapheme) is a user-perceived character. A [frame](../../ontology/glossary.md#term-layout-frame) places the slice, whose [scalar gaps](../../ontology/glossary.md#term-text-gap) are measured in its canonical Block.
