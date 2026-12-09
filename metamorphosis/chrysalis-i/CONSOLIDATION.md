# Chrysalis I · I1-C consolidation and qualification

**TRANSITION · 8 December 2026 · submitted for independent review.** I1-C adopts bounded text chunks and optional, demand-raised Cell pages. Standoff Properties retain the existing explicit numeric contract. A sparse anchor can survive insertion ahead of 10,000 annotations with zero Property rewrites, but an I1 consumer still receives 10,000 numeric changes. The largest visible costs were selection reconciliation in a million-scalar native textbox and updating a fully expanded 10,000-row range inspector. I2 requires separate authorisation. [Try the native editor](html/i1.html) · [Try the SolidJS host](html/i1-solid.html)

## Control and method

The control is Git revision `d0badbfe725e9da813130b8d92e7ffeb5cb1a26c`. The paired runner extracts that tree to a temporary directory, runs the original benchmark there, repeats it against the integrated writer and checks both editors after each of 400 seeded public commands. It compares receipts, ordered Property and segment identities, exact strings and every original delta field, including Undo/Redo. The new scalar counts in a splice are additive. A separate 260-step scalar-array oracle checks the three sequences and a 160-step membership oracle reconstructs annotations across four anchorage implementations. [Control manifest](qualification/i1c/BASELINE.md) · [Differential runner](qualification/i1c/pair.mjs) · [Generated and lifecycle tests](test/consolidation.test.mjs)

Fixtures use 1,000, 10,000, 100,000 and 1,000,000 scalars, and 0, 100, 1,000 and 10,000 Properties. Seven 10,000-Property distributions cover a disjoint suffix, sparse disjoint segments, dense overlaps, shared boundaries, long spans, strict crossings and a hot editing region. Mixed text includes a supplementary butterfly, combining acute, Arabic, Latin and newlines. The browser timing passage uses ordinary words to isolate native editing and layout. Hardware was Apple M1, 8 GiB, macOS 27.2.1 arm64, Node 22.12.0 and headless Chrome 158.0.8127.108. [Workloads](qualification/i1c/workloads.mjs) · [Distributions](qualification/i1c/anchors.mjs)

Timings are elapsed milliseconds. The original harness records five fresh builds and 100 measured cycles after 20 warmups. Candidate sequence timings interleave six edit classes for 120 iterations per candidate and size. Anchor timings repeat seven times. Browser profiles separate mount, synchronous dispatch, native calls, animation-frame callback execution and post-GC JS heap. Heap differences are estimates affected by GC, sharing and VM warmup. They exclude native layout and GPU memory. Allocation, reference-copy and index counters remain independently auditable. Percentiles and observed maxima for individual cases are in the JSON. [Paired measurements](qualification/i1c/paired.json) · [Final integrated rerun](qualification/i1c/paired-repeat.json) · [Sequence and anchorage measurements](qualification/i1c/comparison.json)

## What to store at a boundary

The public coordinate identifies a **gap** between Unicode scalars. A scalar may occupy two UTF-16 units. A grapheme can span multiple scalars and the browser may shape several into a glyph. A Cell is an optional in-memory object for a scalar. A sparse anchor is an in-memory handle resolving to a gap. A Property boundary combines its position with the annotation type’s insertion affinity. A DOM Range belongs to a mounted occurrence. Only the Document’s Property and segment identities participate in semantic history. I1 admits nonempty half-open ranges. Nonempty replacement of an entirely consumed range preserves its identity on the replacement. Pure deletion can retire it. [Range rules](core/ranges.ts) · [SDK](sdk.ts)

For an insertion before 10,000 annotations in a 100,000-scalar Block, the following captures the first edit’s work and the median of seven timings. The ordering step is included in numeric projection. The delta column separately prices constructing explicit changes from two available snapshots. Full delivery also needs the preimage, inverse and interested presentations.

| Candidate | Records examined / written | Index ops | Mutation ms | Project all ms | Build delta ms | Post-GC setup MB |
|---|---:|---:|---:|---:|---:|---:|
| Numeric scan | 10,000 / 10,000 | 0 | 0.742 | 0.193 | 0.352 | 0.46 |
| Indexed numerical endpoints | 0 / 0 | 331 | 0.045 | 0.676 | 0.369 | 5.92 |
| Shared sparse anchors | 0 / 0 | 173 | 0.007 | 0.549 | 0.366 | 3.67 |
| Direct transient Cell references | 0 / 0 | 100,001 | 0.595 | 0.510 | 0.348 | 7.02 |

The indexed models translate whole endpoint pages and handle the intersecting page locally. The sparse variant interns gaps and tracks dependent Property IDs. Unrelated edits preserve handle identity. At a disputed endpoint the model detaches affected dependents, applies each type’s boundary rules and reacquires handles at the resolved gaps. Consequently coincident boundaries can diverge. The last release reclaims an unused handle and empty page. Deletion history stores numeric preimages. Direct Cell references also track dependents, but the measured implementation allocates a Cell per scalar, updates surviving indices and moves 200,001 array slots on this prefix edit. None of the candidates requires DOM or persisted Cell IDs. [Candidate implementations](qualification/i1c/anchors.mjs) · [Identity, reclamation and reconstructed membership checks](test/consolidation.test.mjs)

The same edit still yields 10,000 numeric changes for every candidate. In the shared-boundary case the sparse candidate took 7.457 ms versus 0.846 ms for the scan. Its overlap query visited 10,000 records and resolved 20,000 endpoints in the suffix case. The ordered endpoint structure helps translation but does not answer arbitrary overlap queries economically. Range-query, inverse, removal and creation work are recorded separately. Keep the numeric writer for I1-C. Revisit sparse anchorage with an interested-range index, compact replayable translations and an explicit compatibility decision for existing subscribers. This also determines whether anchors should share the text directory. An integrated AnchoredTextSequence would add an ownership contract before that question is settled. [Measurements](qualification/i1c/comparison.json) · [Open question Q56](../progress/open-questions.md#q56)

## Text, Unicode and optional Cells

| One million mixed scalars | Build ms | Typing median / p95 ms | Random delete median ms | Large paste median ms | Full read median ms |
|---|---:|---:|---:|---:|---:|
| Flat string and global supplementary index | 12.2 | 1.003 / 1.675 | 0.737 | 3.317 | 0.001 |
| Bounded chunks and prefix directory | 39.4 | 0.058 / 0.096 | 0.012 | 8.355 | 0.416 |
| Piece Tree prototype | 11.8 | 0.006 / 0.042 | 0.006 | 1.723 | 0.313 |

The flat string keeps whole-text export cheap. At a million scalars its global supplementary index performed 57,125,080 writes over the workload. Chunk-local indexes performed 2,409,665, alongside 374,928 directory updates. The final chunk sequence had 1,117 leaves. A prefix edit still updates the suffix of this directory. Large paste pays to construct owned bounded strings and index the inserted data. Full export joins the leaves on first demand after mutation. Arbitrary range reads touch only intersecting leaves. Undo explicitly retains removed and inserted strings while reachable from history. [Sequence implementation](core/text-buffer.ts) · [Full results including latency, index work and memory](qualification/i1c/comparison.json)

The Piece Tree experiment uses an implicit treap over immutable original/added spans with scalar and UTF-16 subtree totals. It borrows the storage idea from VS Code and uses a smaller independent implementation for comparison. It won the isolated large edit timings. The final 107 live pieces referenced an arena containing 21,379,928 UTF-16 units before explicit compaction. Rebuilding into one buffer took 9.2 ms in this run. Automatic compaction, worst-case balance, retention under history, and compaction scheduling would be additional production responsibilities. Bounded chunks provided a measured improvement in the integrated writer with simpler reclamation. Line-break aggregates and anchor slots have no current semantic caller. The browser retains responsibility for visual lines and shaping. [Prototype](qualification/i1c/piece-tree.mjs) · [VS Code’s text buffer reimplementation](https://code.visualstudio.com/blogs/2018/03/23/text-buffer-reimplementation)

| Optional Cell model, one million scalars | Initial heap MB | Build ms | Random access p95 ms | Insert median ms |
|---|---:|---:|---:|---:|
| Array of objects | 52.64 | 106.73 | 0.0016 | 6.490 |
| Doubly linked, finger access | 81.00 | 186.56 | 4.6195 | 0.002 |
| Indexed pages raised on demand | 0.19 | 0.30 | 0.0407 | 0.167 |
| Sparse numeric Map | <0.01 | 0.004 | 0.0031 | 0.126 |

Each trial reads up to 2,048 neighbours, then samples 20 random positions, checks identity across insertion/deletion, closes the representation and measures release. The linked insertion starts with its finger already nearby. The sparse Map visits all retained Cells on each edit (82,760 lookups over this workload). Paged Cells allocated 7,168 objects and copied 7,668 live references, versus 40,000,020 copies for the array. The page directory performed 81,670 index writes. A short local array still offers economical indexed access within a raised page. Adopt optional pages as a derived view. The native editor requests zero Cells. An external party retaining a Cell retains just its frozen scalar object. [Cell results, sequential traversal and cleanup](qualification/i1c/cells.json) · [Comparison harness](qualification/i1c/cell-compare.mjs)

## Integrated performance and browser costs

Public headless insertion in an unannotated Block, measured with the original benchmark in both trees, in milliseconds.

| Scalars | I1 median / p95 | I1-C median / p95 |
|---:|---:|---:|
| 1,000 | 0.0083 / 0.0129 | 0.0099 / 0.0240 |
| 10,000 | 0.0182 / 0.0565 | 0.0067 / 0.0263 |
| 100,000 | 0.1229 / 0.3778 | 0.0093 / 0.0134 |
| 1,000,000 | 1.3173 / 3.7089 | 0.0107 / 0.0115 |

With 10,000 suffix annotations, paired insertion p95 was 5.362 ms in I1 and 5.092 ms in I1-C. Both changed 10,000 records. The earlier I1-C build, before adding spare capacity on local splits, measured million-scalar insertion medians of 1.2594 ms for I1 and 0.0254 ms for I1-C. The final table above uses the rerun after that change. The short-text p95 and the large-paste results illustrate why a single speedup would misstate the evidence. The original Flint application also completed real Chrome text entry and Undo with zero snapshots, vault row reads, status reads and service requests before and after. Its twelve-sample synchronous median was 6.1 and 10.0 ms, p95 16 and 15 ms. This is a separate application and an environmental control. [Paired run](qualification/i1c/paired.json) · [Rerun](qualification/i1c/paired-repeat.json) · [Flint samples](qualification/i1c/flint.json)

| Chrome workload | Mount ms | Dispatch median / p95 ms | Retained JS heap estimate MB |
|---|---:|---:|---:|
| 10k scalars, 64 marks, headless | 0.0 | 0.1 / 0.2 | 0.16 |
| Same, one occurrence | 2.0 | 0.4 / 1.5 | 0.19 |
| Same, two occurrences | 1.2 | 0.5 / 2.0 | 0.09 |
| 1M scalars, headless | 0.0 | 0.1 / 0.2 | 2.09 |
| 1M scalars, one occurrence | 0.7 | 16.4 / 238.0 | 1.11 |
| 100k scalars, 10k marks, one occurrence | 644.9 | 15.5 / 129.7 | 2.86 |

Mount measures synchronous construction. Browser layout, repaint and subsequent selection can incur costs later. The first five cases used 30 alternating edits, discarding the first six latency samples. Six edits were measured in the expensive last case. Native-call and frame totals include all edits. In the million-scalar mounted case the 30 native text patches took 322.6 ms total and 15 actual selection writes took 3,313.8 ms. For 10k scalars, a second occurrence doubled native patches from 30 to 60. Neither reused semantic edits nor reduced Cell work can eliminate the cost of a large editable DOM Text node. The unchanged I1 browser runner exercised native IME, selection and two-view behaviour. On its 10,000-scalar, 64-mark workload, one-view dispatch p95 was 1.2 ms in I1 and 1.5 ms in I1-C. With two occurrences it was 3.7 and 2.3 ms respectively. Both integrated runs reported zero full-text and full-mark reads during the timed edits. [Browser measurements](qualification/i1c/browser.json) · [Preserved browser runner against I1-C](qualification/i1c/original-browser.json) · [I1 browser control](qualification/browser.json)

A prefix edit translated 10,000 native highlight ranges automatically. The adapter wrote **zero** range endpoints but still updated 10,000 inspector captions per edit. Retaining each caption Text node and checking the existing selection reduced six callbacks’ cumulative time from 25,201.5 to 8,457.9 ms. Selection writes fell from six to three. The 60,000 caption updates remain a visible bottleneck. Browser timing does not isolate shaping or measure time to pixels on a physical screen. The expanded inspector and million-scalar editable surface remain unqualified for uninterrupted interactive typing at these extremes. A demand-limited inspector is a candidate for review. [Before caption retention](qualification/i1c/browser-before-caption.json) · [After](qualification/i1c/browser.json) · [Browser instrumentation](qualification/i1c/browser-fixture.mjs)

## Ownership, invariants and coherence

| Structure and owner | Invariants, update and release | Consumers and cost |
|---|---|---|
| TextBuffer in each writer-owned TextState | Well-formed strings, at most 1,024 UTF-16 units per leaf. Each leaf owns its supplementary offsets. Cumulative scalar and unit ends agree with leaf lengths. Prepare validates and computes the change before install. Local splits leave space for subsequent typing. Dropped leaves become collectible. | Admission, replay, bounded reads and native gap conversion. Binary directory lookup plus local coordinate lookup. Prefix changes may rewrite the leaf-directory suffix. Whole export caches one joined string, invalidated on edit. Replaces the flat string and global supplementary array. |
| Document records and per-Block bucket | One immutable value per live Property, indexed by ID locally and by owner. The same commit updates both maps. Empty final segments retire under pure deletion. One Document history retains exact before/after values. Diverging edits drop redo history. | Replacement scans the target Block’s marks. Owner history applies explicit changes directly. Undo/redo can target a sibling Block through the same owner. Entering the writer does not plan, validate or scan the repository. |
| Optional Cell directory (then named CellRuns) owned by a materialisation | Run lengths and cumulative ends reflect the committed splice. A first lookup raises at most 256 Cells. A local split copies surviving references. Removed Cells leave the directory. Explicit release, subscription failure or owner closure clears runs and the reader callback. | Only callers requesting Cells pay the directory and demand costs. Early reads during publication catch up exactly once from the accepted target delta. Removes eager whole-block Cell object construction and whole-array splice copies. |
| Block, revision and dirty Channels owned by writer | Snapshot eligible subscriptions per channel. Respect explicit withdrawal, detach failures and continue. Revision increments once. Dirty derives from the existing owner history. Disposal closes listeners and releases text, Property maps and history. | Block observers receive only their target’s content. Owner observers select revision or dirty transitions. Work counters distinguish channel eligibility, delivery attempts and failures. |
| Occurrence state owned by HTML mount | Mount reads a snapshot once. Each occurrence owns its native node, input lease, range rows and pending map keyed by Property ID. Synchronous text patch precedes deferred annotation work. Unmount cancels queued work and releases highlight handles. | Native input and programmatic SDK edits share the writer. Highlight endpoints are compared before writing. Selection reconciles only when the actual anchor, focus or offsets differ. An expanded inspector still tracks every displayed coordinate. |
| HTML style registry and Solid component | Versioned annotation keys identify renderer-scoped styles. A mount snapshots the available entries. The Solid component owns visibility and a projection of committed revision. Component cleanup releases the occurrence and its own subscriptions. | Foundation and third-party providers use the same registry. Missing styles retain a labelled range in the inspector. Registration rejects duplicate keys. Composition and dynamic provider withdrawal require a later contract. |

The headless bounded-work assertions prohibit whole-text export during a million-scalar prefix insertion, constrain directory writes, preserve a remote Cell identity, and limit directory growth during 2,000 consecutive insertions. The fixtures also assert no new full mark or Block reads during ordinary typing. Diagnostics count units retained by undo and redo without inspecting the stacks on each edit. The number excludes object headers, marks and shared backing allocations. [Bounded-work tests](test/consolidation.test.mjs) · [Writer and history](core/document.ts) · [HTML occurrence](html/text-view.ts)

## Six mutations through the public editor

1. **Insert before 10,000 annotations.** An SDK replace at gap zero reaches `DocumentWriter.#dispatch`, then `#planReplacement`, `TextBuffer.prepare` and `reanchor`. The writer visits and changes 10,000 target segments, joins zero full text strings, commits one revision and delivers one Block delta in the paired fixture. An HTML occurrence patches one Text node immediately. The dense browser fixture shows native ranges can shift without endpoint writes even when all inspector captions change. [Paired counters](qualification/i1c/paired-repeat.json) · [Browser counters](qualification/i1c/browser.json)
2. **Insert inside a dense overlap.** At gap 50,000, 10,000 intersecting or endpoint-adjacent segments follow their type’s affinity. The integrated fixture records 10,000 visits and 10,000 changes, one Block delivery and zero full mark reads. The occurrence queues changed IDs for one frame. Interior membership remains intact and the public endpoints move. [Distribution and integration runner](qualification/i1c/pair.mjs) · [Recorded work](qualification/i1c/paired-repeat.json)
3. **Delete across both boundaries.** The walkthrough deletes 109,999 scalars, including the last segment of an external Place annotation. `reanchor` yields retirement. `#commit` deletes the same ID from both maps and delivers one change with a before value. The occurrence removes the inspector row and highlight. A nonempty full replacement takes the preservation branch instead. [Executed walk](qualification/i1c/walkthroughs.mjs) · [Counters](qualification/i1c/walkthroughs.json)
4. **Paste 100,000 mixed scalars.** The SDK command inserts 112,500 UTF-16 units. The buffer prepares the affected leaves and updates their directory suffix. One Property moves and history retains the 112,500 inserted units. The measured transaction produced no full-text read or join. Each mounted client can apply the supplied native splice directly. [Walkthrough results](qualification/i1c/walkthroughs.json)
5. **Undo the substantial deletion.** `#execute` takes the top history entry, `reverse` swaps text and Property preimages, and `#commit` reinstalls them. Segment visits are zero, one Property is restored, and history text-unit growth is zero as the entry moves to redo. Independent reads after the transaction verify the complete text and exact Property identity and value. An attached occurrence re-creates the released range. [Writer](core/document.ts) · [Executed checks](qualification/i1c/walkthroughs.mjs)
6. **Mutate from an independent extension.** A caller installs `external/place@1` through the public registry, annotates gaps 30–45 and replaces the annotated text with “Rome” through `dispatch`. Revisions one and two deliver one change each. The replacement visits one segment, preserves its ID and follows the four replacement scalars. The browser’s independent Name extension uses the equivalent registration path for HTML and lets a Solid control dispatch punctuation while its editor is unmounted. [Headless extension](qualification/i1c/walkthroughs.mjs) · [Solid extension](qualification/i1c/hybrid.mjs)

## Lifecycle, framework boundary and source audit

**Disposal during publication.** Runtime disposal first checks every writer. A busy writer rejects the request before any owner or map is changed. A subscriber can catch the error and retry after dispatch. An uncaught error detaches only the failing subscription. Other eligible listeners receive the accepted revision. Successful disposal is idempotent. Reentrant same-owner writes and stale base revisions still reject at admission. [Runtime disposal](core/graph.ts) · [Regressions](test/consolidation.test.mjs)

**Owner versus Block delivery.** Sibling content edits wake the owner revision channel. Only clean/dirty transitions wake the dirty channel. A rejected or no-op command leaves the revision unchanged. Withdrawing a subscriber immediately ends its eligibility. Block-local subscriptions keep their existing target. If an earlier subscriber reads a derived Cell page during publication, `Editor.publishing` exposes the accepted splice for that target until dispatch returns. The engine and browser still have one semantic authority. [Public port](sdk.ts) · [Channel implementation](core/subscriptions.ts)

**Subscriber and presentation failure.** Channel delivery increments the failure counter and calls the optional failure handler after detaching that subscriber. An exception in that handler is also counted. A mounted subscription failure or deferred annotation failure invalidates that mount, aborts listeners, releases leases and ranges, removes its editable surface and displays an accessible stale notice. Explicit close removes the notice. A fresh mount reads current authoritative state. A forced native patch exception left revision four accepted, the stale occurrence visibly unavailable, and a reopened editor displaying both committed punctuation changes. This scopes invalidation to the surface handed to `views.mount`. [Mount and failure handling](html/views.ts) · [Browser fault injection](qualification/i1c/browser.mjs)

**SolidJS.** The experiment uses a real Solid component, signals, effects and cleanup. A control invokes the ordinary SDK writer. Only committed owner metadata updates its revision signal. Text input, selection, IME and highlight handles belong to the nested native occurrence. The proof typed “!”, closed the editor, appended “.” through the SDK, reopened to “Leonardo da Vinci!.” and recovered from a forced failure. An edit delivered one Block plus two owner notifications with the occurrence open and zero Block plus one owner notification with it closed. Disposal left the host empty. The headless package has no Solid or DOM dependency. [Host source](qualification/i1c/hybrid.mjs) · [Executable experiment](html/i1-solid.html) · [Lifecycle counts](qualification/i1c/browser.json)

**Standoff extension parity.** Both Red/Blue and the independent Name provider call `registerMark`. Text looks up the installed style by type during projection. Native CSS Highlight styling supplies the renderer-specific colour. Multiple categories can overlap according to native CSS highlight painting. Missing providers leave readable coordinates and the semantic record intact. The trial has one HTML style per type and snapshots providers at mount. Rich precedence, glyph substitution, multiple augmentations and live provider withdrawal remain design work. [Foundation registration](extensions/foundation-html.ts) · [Third-party registration](qualification/i1c/hybrid.mjs)

### Source review order

| Order | Read | What to follow |
|---|---|---|
| 1 | [SDK](sdk.ts), [root exports](index.ts), [HTML exports](html.ts) | Additive length, bounded read, publication, owner subscription and diagnostics. Existing consumers still receive explicit numeric marks. |
| 2 | [Text buffer](core/text-buffer.ts), [coordinates](core/coordinates.ts), [Cell pages](core/cell-directory.ts), [materialisation](core/cells.ts) | Prepare/install boundary, Unicode validation, split and compaction rules, positional lookup and catch-up during publication. |
| 3 | [Document writer](core/document.ts), [subscriptions](core/subscriptions.ts), [graph](core/graph.ts), [range policy](core/ranges.ts) | Admission → accepted text and Property changes → history → Block → owner. Private mutation remains inside its owning subsystem. |
| 4 | [Mounts](html/views.ts), [Text occurrence](html/text-view.ts), [input gateway](html/gateway.ts), [foundation views](extensions/foundation-html.ts), [native demo](html/demo.ts) | Actual dispatch, provider discovery, synchronous patch, deferred handles, failure and cleanup. |
| 5 | [Solid fixture](qualification/i1c/hybrid.mjs), [Solid entry](html/i1-solid.html), [native entry](html/i1.html), [trial CSS](html/i1.css), [Atlas bundle](../../atlas-viewer/build.mjs), [Atlas link resolution](../../atlas-viewer/src/Reader.jsx) | Inspect public imports and verify both browser entries use the same editor. |
| 6 | [Dependency tests](test/boundaries.test.mjs), [new regressions](test/consolidation.test.mjs), [candidate harness](qualification/i1c/compare.mjs), [paired control](qualification/i1c/pair.mjs), [browser probe](qualification/i1c/browser-fixture.mjs) | The TypeScript AST audit includes imports, re-exports and dynamic calls. Core and foundation compile without DOM/Node ambient types. External proof clients are restricted to public entries. Performance models can import private structures only inside qualification. |

The audit follows the call paths as well as imports. Foundation registration installs through the same registry as Name. Both native input and Solid dispatch through the editor port. Only the writer installs semantic text and Property changes. Neither browser entry imports candidate anchor or piece implementations. The headless test exercises the same writer instantiated by both mounts. Static import analysis cannot prove every runtime behaviour, so the suite also checks rejection, exact replay, sibling silence, failure recovery and reference lifetime. [Dependency checks](test/boundaries.test.mjs) · [Original audit at I1](REVIEW.md)

Counting physical production TypeScript lines with the same inclusion rule as the control gives 1,956 lines across 18 modules, up from 1,397 across 15. The core grew from 600 to 1,035 lines, HTML from 563 to 656, the foundation extensions changed from 117 to 114, SDK declarations grew from 109 to 143 and the two public entries retained eight lines. The added core modules isolate chunk storage, Cell pages and subscription lifecycle. The eleven I1-C qualification and Solid fixture scripts comprise a separate 1,383 lines. The runtime ships one text engine. [Baseline inventory](qualification/i1c/BASELINE.md)

## Specification dispositions

| Status | Disposition for review |
|---|---|
| Established | Retain owner authority, scalar-gap SDK, type-specific affinity, full replacement preservation, exact inverses, public extension parity and scoped content deltas. |
| Recommended | Specify atomic rejection of disposal during publication, separate owner revision/dirty channels, explicit mounted-stale recovery, and renderer-owned Standoff registration. Allow a framework component to host an independently owned native editor. |
| Provisional | Bounded text leaves, local supplementary indexes, paged optional Cells, demand-cached full export and the synchronous publishing accessor. Capacities and storage choices remain private. |
| Unresolved | Compact suffix deltas, compatible inverse/query semantics and sparse anchor promotion. Demand-limited dense inspectors, million-scalar native selection cost and practical limits on long-session history need further evidence. |
| Deferred | I2, persistent managed Text Layers, intentional point Properties, rich Standoff provider composition, broader framework migration and alternative renderers. |

The implementation and experiments are available for independent source and architectural review. Changing the public delta contract or proceeding to I2 requires a new decision. [Transaction addendum](../specifications/chrysalis-i/transactions.md) · [Host addendum](../specifications/chrysalis-i/services.md) · [Q56](../progress/open-questions.md#q56)

## Reproduce

Install repository and Atlas dependencies as described in the trial README. Use Node 22.12 or later and installed Google Chrome. From the trial directory, these commands print independent results. The private browser runners start ephemeral servers. The paired runner requires the recorded control commit in local Git history.

```sh
npm run check
npm test
npm run bench
node --expose-gc --experimental-strip-types qualification/i1c/pair.mjs
node --expose-gc --experimental-strip-types qualification/i1c/compare.mjs
node --expose-gc --experimental-strip-types qualification/i1c/cell-compare.mjs
node --experimental-strip-types qualification/i1c/walkthroughs.mjs
npm run test:browser
node qualification/i1c/browser.mjs
```

From the repository root, exercise the Atlas catalogue, browser navigation and the separate Flint application. The output directory for Flint should be unique to the run.

```sh
npm --prefix atlas-viewer test
npm --prefix atlas-viewer run test:browser
BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_TYPING_SAMPLES=12 \
  BENCHMARK_OUTPUT=/tmp/chrysalis-flint-reproduction node scripts/benchmark-flint-typing-browser.mjs
```

## Glossary

- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Directory](../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Owner revision](../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
- [Anchor](../ontology/glossary.md#concept-anchor) — A position with affinity, or a durable locator of an object/passage.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Repository revision](../ontology/glossary.md#term-source-revision) — The Git commit defining the source tree under examination.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
