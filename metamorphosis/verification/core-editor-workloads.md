---
id: CORE-EDITOR-WORKLOADS
model: TRANSITION
witnesses: [W53, W54, W55, W56, W57, W58, W59]
verification: [EW01, EW02, EW03, EW04, EW05, EW06, EW07, EW08, EW09, EW10]
questions: [Q45, Q46, Q47]
---
# Measuring the cost of an edit

### Historical measurements

The shared-occurrence qualification opened a copy of the February 1507 Michelangelo letter in real Flint and edited a 499-character paragraph with its annotations and 1,000 unrelated Explorer entries. Each burst alternated 20 insertions and 20 backward deletions. On the Apple M1, the headed Chrome 158 compact comparison reports warm next-frame p95 of **17.5 ms** with the manager closed and **33.8 ms** with five related Portals. Structural monitoring separately reports 720 range reads in 40 edits with the manager closed and 720 with five unrelated Portals. Instrumented counts and headed timings describe different runs. A browser frame callback also includes scheduling delay. [Method and historical results](../../SHARED_OCCURRENCE_PERFORMANCE_QUALIFICATION_REPORT.md) · [Raw events](../../docs/qualification/shared-occurrences/typing-runs.jsonl)

In the resident-boundary qualification, the 500-character, 274-annotation headless fixture reported handler medians of **7.6–9.7 ms** resident and **19.2–19.8 ms** numeric. The sparse fixture produced no consistent handler win across both runs. The results combine boundary representation with other changes such as reduced cloning and downstream enumeration. The same report finds that dense 5,000-character text exceeded a 16.7 ms handler interval. These measurements were inherited. Phase V sets no measured latency budget for a reconstruction. [Resident fixture, environment and distributions](../../RESIDENT_CELL_BOUNDARY_QUALIFICATION_REPORT.md)

### Static cost analysis

Endpoint lookup follows removed Cells and their owners. It does not detect all overlapping assertions. The baseline containment query checks the Block’s master Property collection by direct endpoint indexes. With P local segments examined and h matches, count P comparisons separately from the work to return h results. A boundary-only query reads the target Cell’s inverse arrays. Array splicing or updating stored positions can cost the displaced suffix. A flat immutable string can copy a paragraph, and a grapheme boundary may depend on context outside the replaced slice. A touched current resident range can trigger a full survivor-list scan. Splitting structure or editing a shared definition can visit genuine dependants. Distinguish those costs from visits to unrelated Documents, assets or UI. Instrument work both before and after deferred callbacks. [Observed splice](../../src/block-tree/resident-cells.ts#L252) · [Per-operation cost factors](../specifications/core-editor-operations.md)

### Proposed workload matrix

Use the normal Flint entry point for native typing, the actual SDK input for CodeMirror, and independent instrumented runs for counts. Fix build, feature flags, device, browser/GPU, viewport, shaping/font, text, annotation distribution and visible peers. Warm and measure cold starts separately. Alternate trial order, report sample size, p50/p95/tails, handler, next-frame and settled work. Compare resulting text, selections, exported property tuples, source proof and Undo against a reference model before interpreting performance.

| ID and controlled change | Count or measure | Observation that would falsify the proposed contract |
|---|---|---|
| EW01 · Short vs long Block and long Document. Insert at start, middle and end repeatedly. Separately grow only unrelated paragraphs. | Scalar allocations, suffix writes, bytes copied, DOM node visits/writes, property enumeration, canonical planning/validation, snapshot creation. | Unrelated paragraphs get scanned; one character rebuilds all DOM nodes; a global snapshot hides behind a cheap-looking command. |
| EW02 · Sparse vs dense overlapping properties. Insert inside, delete a shared boundary, consume a range. | Inverse-array entries for boundary lookup, master collection visits per requested containment scan, matches, survivor-list reads, semantic-status updates and numeric exports. | A changed mention is missed despite stable endpoints, a boundary-only action performs a containment scan, or an explicit containment query misses an enclosing Property that has neither endpoint on the target. |
| EW03 · Paste 1/100/10,000 units and a structured multi-paragraph fragment. | Allocated Cells, imported definitions, ID mappings, DOM writes, commit/Undo count, malformed-input rollback. | Repeated paragraph remaps per inserted character, duplicated definitions or a half-applied paste. |
| EW04 · Split/merge at start, middle, end and through a scholarly range. Move a Block among siblings. | Retained IDs, segments, parent validations, placement notifications and unaffected sibling payload reads. | Stale source proof is marked verified, history loses a Block ID, or the move rewrites untouched text. |
| EW05 · Zero, one and five related/unrelated occurrences. Hide, change width, deliver a duplicate or skip a revision, release. | Per-mount subscriptions invoked, no-op handlers, Cell/SPAN allocations, local selections, independent shape updates, retained leases. | Pointer equality required across hosts; duplicate edit, unmounted work or an unrelated reader refreshing. |
| EW06 · Decomposed mark, ZWJ emoji, Arabic/Hebrew directionality, dead key, dictation and actual OS IME on native and SDK hosts. | Preedit vs accepted events, canonical commits, dirty transitions, native selection direction, stale-base rejection and Undo steps. | Half a surrogate, broken cluster, duplicate commit, shared provisional text or inability to recover a rejected preedit. |
| EW07 · Local OCR correction, translation and Claim evidence open in a second viewer. Repeat with many unrelated Folio assets. | Interval/validity marks, OCR/re-extraction/network calls, pinned proof resolution, active vs dormant query refresh, graph writes. | Ordinary typing reads unrelated assets, overwrites historical proof or treats structural survival as scholarly approval. [FV01–04](../specifications/folio-source-correspondence.md#verification) |
| EW08 · Grow unopened files, unrelated Entities, inactive Dossier instruments and unmounted viewers with same active input. | Vault reads, repository passes, document snapshots, persistence writes, backlink enumerations, subscriptions, Explorer row updates. | Any growth in edit-driven work attributable solely to those unrelated populations. A delayed full scan also fails. |
| EW09 · Same text, new font/width, zoom and transformed host; scroll without reflow; rewrap interior with unchanged endpoints. | Layout reads per dirty line/generation, retained fragment hits, DOM/SVG writes, reused shapes, pointer hit coordinates. | Pure scroll remeasures every character, two consumers measure the same boxes separately or stale boxes serve hit tests. |
| EW10 · Empty Block, point-only notes, Ghost detach/restore, directional Scry return, keyboard and screen-reader navigation through an embedded specialist. | Exact gaps, owner of native focus, undo identity, stale bookmark outcomes, accessibility announcements, retained ephemeral collections. | Restore invents a citation or focuses a removed mount; a temporary selection dirties the resource or survives disposal. |

For parity, run the same admissible edit on resident and numeric representations, then export at both revisions before and after eviction. Record current worst-case paragraph scans explicitly. A cheaper data structure earns adoption only if it preserves semantics and improves the measured workload. [Existing parity assertion](../../src/block-tree/resident-cells.test.ts#L40) · [Original programme for coherence](evidence-plan.md#locality) · [Ten worked traces](../atlas/microarchitecture/core-mutation-traces.md)

<a id="containment"></a>
### Baseline comparison for EW01–02

Use the existing annotated Flint letter and sparse/dense fixtures above. Distribute Properties across Blocks, then concentrate the same number in one Block, including nested, crossing, coincident and singleton ranges. Measure three actions separately: typing with no containment consumer, inspecting all Properties on the caret Cell, and deleting a Cell that serves as many endpoints. Verify memberships against a plain scan in authored order. Record scans and records examined, inverse entries visited, matches returned and latency at actual interaction frequency.

Repeat the same batch edit at the beginning, middle and end with BMP and non-BMP text. Count prefix visits, suffix visits, writes to logical indexes and UTF-16 starts separately, allocations, and residue after release. Compare every start and the terminal gap with a full recomputation outside the timed path. Include equal-scalar/different-width, equal-width/different-scalar and equal-both replacements. Vary unrelated Block count as a control. The existing bulk-edit test counts scalar index writes on surviving Cells; UTF-16-only writes need a separate counter in future qualification. [Existing assertion](../../src/block-tree/resident-cells.test.ts#L40)

Keep the direct-reference baseline unless representative measurements attribute repeatable user-visible cost to containment itself. If such evidence emerges, compare any candidate on identical data and query frequency, including insertion/deletion maintenance, peak and retained memory, release and implementation complexity. Dense synthetic queries alone do not establish the need to change the default. [Baseline algorithm](../specifications/core-editor.md#containment)

<a id="frame-cost"></a>
### Phase VIII · measure strategic batching

Extend EW05 and EW09 on the real Flint typing path. Compare the same visual output under coordinated occurrence-local measurement and independent consumer demand. Use a broad editor-wide sweep as a diagnostic upper-work control where feasible. Hold text, fonts, wrap width, consumer precision, device, display refresh rate and build constant. Run an underline alone, then add an overlapping preview and vertical navigation. Include an edit burst before one paint, internal rewrap with stable endpoints, font/width changes, scrolling, and a second occurrence at a different width. Separate cold measurements from reuse after the cache is warm.

| Question | Measurement and interpretation |
|---|---|
| How much layout did JavaScript force? | In browser performance traces, attribute synchronous style recalculation and layout nested under geometry reads to the calling phase. Record count, duration and affected scope. Count geometry API calls separately: many reads can share one layout, and one read can force an expensive layout. |
| How much material did the pass touch? | Count directly edited Cells, additional Cells/lines reached by shaping or reflow, unique measured Cells/ranges, read calls, repeated reads of the same geometry at the same generation, cache hits, misses and unused prefetched entries. Distinguish remeasurement required by a new generation. |
| What reached the screen? | Time input DOM writes, geometry reads, cache/delta work and decoration writes separately. Count queued callbacks, executed passes, skipped shapes and SVG mutations. Record p50/p95/tails of pass time and input-to-next-frame, plus missed frame deadlines. Compare elapsed work with the actual frame interval and other work on that frame. Browser frame timing alone does not establish physical input-to-display latency. |
| Was reuse correct and economical? | Compare cached fragments and hit/selection answers with fresh reference measurements in a separate untimed run. Include a missing exact fragment, stale generation, hidden peer and disposal. Report whether the saved reads/layouts outweigh extra upfront reads, retained memory and scheduling cost for each consumer mix. |

These measurements belong to Phase VIII. Existing geometry tests establish fragment and cache behaviours on fixtures. The relative forced-layout cost and frame-budget savings of this proposal remain unmeasured. [Current geometry tests](../../src/rendering/block-render-geometry.test.ts#L7) · [Proposed pass](../specifications/core-editor-occurrences.md#frame-pass)

For the Phase VIII cadence comparison, log the causal chain from accepted edit to first paint and the next geometry consumer. Attribute shared reads to the pass that produced them. Count later consumers served, reads duplicated across passes, invalidations merged, and work scheduled after a mount was released. Include a run with decorations and previews inactive to price speculative measurement. Report where compaction saves total work yet misses an input or paint deadline. A candidate succeeds only for the workloads where it preserves the reference answers and locality within the observed budget. [Occurrence geometry passport](../atlas/coherence-cadence-passports.md#cc02)

## Glossary

- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Portal](../ontology/glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [UTF-16 code unit](../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
