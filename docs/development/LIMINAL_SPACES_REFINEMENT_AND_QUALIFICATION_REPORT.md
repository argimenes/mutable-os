# Liminal Spaces refinement and qualification

29 November 2026 · Mutable OS · Milestone 2

## 1. Executive summary

An author can now attach a selection to an existing note, move among its referents, detach one passage, or delete the note and its incoming associations together. The note keeps its authored identity. Saved retrieval results identify the note, its space and its owner alongside the source ranges. The existing default-on `liminalSpaces` flag controls the editor UI.

Two findings qualify the result. A clickable superscript at a range endpoint overlapped the next glyph at every sampled mid-text boundary, so the editor keeps paragraph-end markers. The principal editor retained its mount and the measured typing path avoided whole-repository work. The cold and stress frame tails still preclude an unconditional responsiveness sign-off.

## 2. Implementation changes

Association commands reuse the projection's sparse reverse anchor index, the canonical transaction API and the existing origin map for surviving annotations. A historical bit on the note records a previous association. Selected referent, menu state, navigation cancellation and highlighted range belong to the mounted occurrence. The principal Cell sequence, manual Save command and native document format continue to carry the existing authored content.

**Near passages** now retains each mounted source paragraph's segment lookup by canonical revision. Geometry still comes from the editor's retained native range measurements. Folding releases the panel and its observers. This change followed a pilot in which laying out two marginal panels caused 800 reads of a sentinel paragraph's annotations over 40 edits at the 200-note load. Section 9 reports the repeat measurements.

## 3. Anchor-local markers

The Chrome prototype placed a 19 CSS-pixel button in the paragraph's annotation surface, outside the editable flow, and measured the following glyph with a native Range. Its clickable rectangle intersected that glyph at **21 of 21 sampled boundaries**, in each text representation. A second marker at the same endpoint would need additional reserved space. These results describe this placement and button size. The experiment did not determine an optimal collision-free position.

An inline sibling between Cells could reserve layout space, but it would add a boundary to a flow whose native caret resolution and address lookup depend on the correspondence between DOM children and authored Cells. A generated superscript could reserve space but still needs an accessible, independently focusable target and a mapping for native selection. Neither design has a qualified solution for shared endpoints, empty paragraphs, wrapped line ends and composition. A later prototype could reserve a dedicated marker lane and test bidirectional text, zoom and virtualized remounts before exposing it to authors.

The editor therefore keeps the focusable paragraph-end buttons. Each segment still has its own target and uses the note's derived number. Hover or focus previews a nonempty range with the existing temporary SVG decoration. A point navigates to its caret boundary. Scenario H is inapplicable. No marker geometry work is introduced while typing in an independent surface.

## 4. Multiple-referent navigation

Open the note from a source marker to select that marker's segment. **Go to passage** reveals the Page, tab and paragraph for that source occurrence. **Previous referent** and **Next referent** wrap in document order. The numbered indicator opens a native chooser with a Page label and text around each segment. A valid zero-width segment places the caret, including at the end of a paragraph. A nonempty segment selects the current text and briefly highlights it.

Navigation carries the source and segment identities through asynchronous reveal, then resolves the coordinates again. A newer request cancels the earlier request. If the selected segment disappears, the first remaining referent becomes current. When none survive the note remains editable. Navigation never creates an Undo entry.

![Flint showing two source markers for one note, the chosen text range and the open referent picker](liminal-spaces-qualification/referent-navigation.png)

## 5. Existing-note workflow and deletion

1. Place the caret or select one or more segments of principal text. In **Add note to page** or **Add note to document**, choose **Associate with existing note…**.
2. Search note titles or descendant text, or filter by named space. The results show a preview, owner, space and existing referent count. A single picker includes Document notes and eligible current-Page notes. A cross-Page selection can use the common Document.
3. Choose a note. One transaction creates the segment associations. The command checks the captured source revisions and ownership again before writing. If a source changed while the dialog was open, the dialog asks for a fresh selection.
4. **Remove referent** detaches the current segment. **Delete note…** asks for confirmation and removes the directly deleted note and its indexed incoming anchors in the same transaction. Undo restores the content, target identity and associations. The native direct removal command shares the cleanup.

The panel's add button creates an independent note. An unlinked note with `previouslyAnchored` displays **Detached note**. New associations, and explicit removal from a legacy note, establish that bit. A legacy note whose last anchor disappeared before history was recorded has unknowable history and displays **No referents**. A new association can attach to either.

## 6. Semantic extraction and retrieval

A saved SQLite fixture put entity, claim, time and style standoff properties inside a table cell in a Page-owned note, and an entity mention in a Document-owned supplementary note. The live and saved mention inventories matched. The entity binding resolved to the seeded entity. The package extractor returned its relationship, a Trait claim and its participant. These are established graph records referenced by the text. Extraction did not infer a new relationship from the author's prose. The test ran without a UI mount. Changing the edge from west to east preserved the annotation identities and counts. Marking the table opaque removed its descendant's text runs and mentions. The saved and live paths also agreed on the endpoint of an EOF point anchor.

Saved retrieval walks verified local owned edges. Every returned source span carries its resource and occurrence. It also carries its Page where applicable and, within supplementary content, the owner ID, space ID, authored title, edge and note ID where applicable. Missing supplementary provenance identifies principal text. The lexical, vector and hybrid service queries each returned one passage from a twice-anchored note. The existing source hash, occurrence and eligibility checks still govern the result. The service tests also exercised foreign Vault and resource scopes, exact hosted consent, stale evidence, and cancellation. Previously indexed rows get their span provenance rederived at query time. Newly planned chunks respect individual note boundaries. An old chunk may contain spans from adjacent notes until that resource is indexed again.

The **offline demonstrator** expands one eligible saved hit one hop in either direction. It matches authored Cell ranges, including an end-of-paragraph point, to a note under the same Document or Page. It deduplicates candidate chunks and segment IDs, verifies returned spans and debits their token counts from the caller's allowance. One hop and exclusion of the original hit bound cycles. Span provenance distinguishes commentary from source and `reason: authored-association` distinguishes the expansion from a similarity hit. A space title remains an author's label. The demonstrator takes one already-authorized complete saved projection. It supplies no authorization and performs no cross-resource lookup. Empty text has no retrieval chunk. Integrating this into live context assembly would require the retrieval service to recheck eligibility and source currency when emitting each expansion and to budget the original hit and formatting overhead separately.

## 7. Controlled Flint benchmarks

The real Flint shell opened an in-memory copy of the 13 February 1507 Michelangelo letter. Each trial alternated 40 inserts and deletes in the same 499-character principal paragraph, or in a native supplementary paragraph for G. Each load ran twice in fresh Chrome sessions, once in ascending and once in descending load order. Within a populated session the order was B, C, D, E, F, G, then B again. The original editor came from commit `012ea0e64d98a3b7774a4bde45ccc4a487f777c0` and ran the same harness. Notes and anchors were distributed round-robin across four edges and mounted paragraphs. Runs used headless Chrome 158, a 1500 × 990 viewport, SwiftShader and the same fixture, without unrelated test processes. The harness historically selects expanded text. We also ran the application-default compact representation.

**A** is the original editor. **B** has all spaces folded. **C** opens the independent east panel. **D** opens all four independent panels. **E** places the east panel Near passages. **F** places both side panels Near passages. **G** types inside an independent note. The final B measures returning to folded state after the other scenarios.

Timings are in milliseconds. Each cell gives an arithmetic mean of the two runs' statistics for that condition. Dispatch time ends when the editing handler returns. Frame time ends at the next animation-frame callback. Queued caret time is the additional interval to the next microtask in this harness. The frame measurement ends before physical display presentation. Each raw run also contains p95 and maximum values, layout counts, heap samples, observer and mount counts and action timings. [Benchmark data](liminal-spaces-qualification/benchmarks.json)

| Notes | Scenario | Compact sync p50 / p95 | Compact frame p50 / p95 | Expanded sync p50 / p95 | Expanded frame p50 / p95 |
|---:|---|---:|---:|---:|---:|
| 0 | A | 1.8 / 3.7 | 16.8 / 297.2 | 9.5 / 13.3 | 19.8 / 148.1 |
| 10 | B | 2.3 / 4.4 | 29.4 / 318.5 | 6.2 / 9.8 | 28.8 / 154.2 |
| 10 | C | 2.6 / 4.1 | 27.6 / 206.0 | 7.7 / 9.9 | 23.8 / 93.4 |
| 10 | D | 3.1 / 4.2 | 17.4 / 24.2 | 8.6 / 15.1 | 19.0 / 34.8 |
| 10 | E | 2.3 / 3.7 | 23.9 / 162.6 | 7.6 / 11.7 | 22.1 / 121.9 |
| 10 | F | 2.1 / 2.8 | 20.4 / 99.6 | 7.7 / 9.3 | 20.4 / 99.1 |
| 10 | G | 1.5 / 4.0 | 16.7 / 49.3 | 1.3 / 2.2 | 16.7 / 26.0 |
| 10 | B after G | 2.1 / 2.8 | 31.2 / 180.7 | 7.3 / 9.5 | 33.5 / 160.3 |
| 50 | B | 2.3 / 4.1 | 24.5 / 286.5 | 8.1 / 13.2 | 22.8 / 214.7 |
| 50 | C | 2.3 / 3.2 | 27.5 / 139.2 | 8.7 / 10.8 | 27.3 / 138.0 |
| 50 | D | 2.6 / 3.3 | 27.5 / 38.5 | 9.9 / 12.6 | 33.9 / 43.8 |
| 50 | E | 2.2 / 2.9 | 24.2 / 113.7 | 7.9 / 10.6 | 23.3 / 131.2 |
| 50 | F | 2.0 / 2.5 | 20.0 / 100.0 | 8.0 / 9.4 | 26.1 / 94.9 |
| 50 | G | 1.3 / 2.8 | 16.7 / 55.9 | 1.0 / 1.7 | 16.7 / 47.8 |
| 50 | B after G | 2.0 / 2.5 | 21.0 / 252.7 | 7.8 / 10.6 | 21.3 / 164.8 |
| 200 | B | 2.7 / 4.6 | 21.4 / 268.0 | 12.1 / 21.1 | 30.2 / 478.1 |
| 200 | C | 2.7 / 3.5 | 30.6 / 165.8 | 10.5 / 13.9 | 33.5 / 210.7 |
| 200 | D | 1.8 / 3.8 | 47.6 / 150.1 | 8.9 / 14.4 | 64.6 / 117.2 |
| 200 | E | 2.3 / 3.4 | 25.4 / 132.5 | 8.9 / 15.2 | 28.8 / 141.2 |
| 200 | F | 2.5 / 3.8 | 42.7 / 124.2 | 9.3 / 15.8 | 43.0 / 147.0 |
| 200 | G | 1.2 / 3.7 | 17.2 / 23.0 | 1.0 / 1.8 | 16.7 / 20.3 |
| 200 | B after G | 2.1 / 3.2 | 19.9 / 274.9 | 10.2 / 12.6 | 23.0 / 298.5 |

For compact text, the folded 200-note handler's p95 was **4.6 ms**, versus **3.7 ms** for A. At the same load, keeping four independent spaces open raised the frame median from **16.8 to 47.6 ms** versus A. The expanded 200-note folded frame p95 was **478.1 ms** versus **148.1 ms** for A. A separate original-editor control carrying the same 200 source annotations, without panels or notes, produced frame p95s of 104.7 and 179.2 ms. Two trials establish the possibility of a substantial delay. They cannot determine its distribution in regular use.

| Panel action | Compact median handler / completion, ms | Expanded median handler / completion, ms |
|---|---:|---:|
| Unfold | 38.0 / 405.9 | 36.5 / 349.7 |
| Fold | 4.5 / 225.8 | 4.0 / 198.9 |
| Resize | 0.5 / 144.1 | 0.4 / 112.3 |

Completion waits for active animations and two animation frames. At 200 notes the first compact east-panel reveal took 120.9 and 106.8 ms synchronously, and 363.7 and 366.6 ms through completion. D mounted 208 editors, including the eight principal editors. Each 40-edit burst triggered 40–45 Chrome layouts. Queued-caret p95 reached 15.9 ms in compact and 14.8 ms in expanded runs. Pre-collection JS heap samples spanned 15.2–68.2 MiB in compact and 20.6–77.7 MiB in expanded runs. The heap samples establish neither retained size nor a leak.

In separate native browser input runs, creating a note took 87.8 ms in compact and 32.7 ms in expanded text. Chrome text insertion into the focused note took 10.0 and 8.9 ms end to end over CDP. These are single samples. Scenario G above supplies the repeated supplementary-editor timings.

In E/F, the retained-range reads per 40 edits were 0/0 at 10 notes, 80/160 at 50 and 400/800 at 200 in both representations. Both the second panel and the larger number of ranges on the edited paragraph increased the observed work. The sentinel annotation reads fell to zero for every post-fix sample, including F at 200 notes. Compact principal trials preserved the resident inline commit path. G's newly inserted short note used the regular bounded path.

## 8. Editing, compatibility and accessibility

| Area | Evidence |
|---|---|
| Input ownership | In both compact and expanded Chrome, CDP IME composition retained its note mount when fold was requested. Committing 漢 produced the expected text. Undo after switching to the principal editor and subsequent Redo restored the expected note states. A native header accepted text without changing the note. A formatting shortcut while that header had focus left the repository revision unchanged. |
| Clipboard and focus | Browser copy read the selected word from the note. A synthetic clipboard paste inserted into that note and preserved the principal text. The shared gateway's 73 clipboard tests also passed. A focused note moved across edges with its native selection restored. Fold/unfold uses a revision check before restoring a saved selection. |
| Keyboard and pointer | Enter toggled the native notes disclosure. Referent navigation and deletion use native focusable controls. The Chrome range input changed from 100 to 110 by keyboard. Emulated touch changed it from 160 to 100 and produced native pointer capture. Enter on Next referent wrapped to the first of two segments, focused the source editor, and selected Cells 2–6. Platform IME candidate-window behavior, physical touch, assistive-technology announcements and device-specific pointer capture remain unqualified. |
| Native compatibility | A disabled-feature editor preserved the authored supplementary relation and an unknown unrelated relation through native serialization and decoding into a fresh repository. A Page with empty principal children retained its supplementary content. Native packages remapped both references to the same new note ID. A source-only fragment imported into a foreign scope preserved opaque unresolved properties. |
| Search, export and publication | Document Find found and revealed folded content. Main-text scope excluded it. Text, Markdown and HTML exported a renamed space. Publication exercised both omission and explicit inclusion. |
| Two occurrences | Two mounted projections shared an authored note edit. Opening, folding, resizing, scrolling and selecting a referent in one did not change the other's live state. The selected occurrence received focus. Browser preferences can seed a later session's open edges, dimensions, layout and scroll. The most recently saved preference for that resource/owner wins. Referent choice is local to the live frame. |

The focused suites passed **113/113**. Including the two known-baseline suites yielded **124/127**. The three failures are the two existing Page-conversion Undo expectations for focus metadata and the type-extension expectation of an empty registry where `tei/semantic` is installed. Milestone 1 reproduced these on the original checkout. The retrieval service passed **13/13** and both TypeScript projects passed. [Validation results](liminal-spaces-qualification/validation.json)

## 9. Architectural invariants

- The benchmark asserted an unchanged repository revision across panel actions and a stable principal mount through B–G. The expanded and compact editor tests also assert the mount and canonical Undo/Redo behavior.
- Every measured typing burst recorded zero repository snapshots, service requests, reference rebuilds, projection rebuilds and sentinel reads of an unrelated paragraph's payload and annotations. The broad repository validation path rebuilds references, so the rebuild counter also detects entry into that path. This is an indirect check on whole-repository validation. It does not count individual local validation predicates.
- Independent and folded panels used zero retained anchor-range geometry reads. Near passages measured current visible ranges when needed. The retained-range counter covers the shared geometry service. Chrome's layout counter separately covers the entire page.
- All folded samples had zero supplementary editing mounts. In six consecutive one-note fold/reopen cycles per text representation, all six post-fold measurements stabilized at eight mounted text editors, 14 active ResizeObservers, eight IntersectionObservers, two MutationObservers and 313 event listeners after forced collection. In the larger matrix, warm post-fold listener counts can exceed the initial cold count. The repeated-cycle result applies to the one-note fixture. Heap values are point samples.

## 10. Limitations and unresolved issues

The keyboard, IME and touch evidence covers one Chromium engine and automation on one machine. No physical display latency threshold was established. The 200-note fixture concentrates a large number of anchors into the letter's few principal paragraphs, and D mounts all 200 note editors. A profiled expanded folded run gave successive frame p95s of 158.7 and 26.8 ms in the same session. The CPU trace identifies the native inline commit path, and substantial time in browser/idle samples. It does not attribute the long frame tail to a specific component. Cold and warmed trials should be retained separately in any release decision.

The picker searches eligible notes on demand when opened. Large rich note collections could make opening it expensive. Explicit deletion cleanup covers the individual note operation. Enclosing-space deletion and custom relation rewrites require separate qualification. Malformed imported anchor identities or invalid ranges are outside the tested round trips. Point navigation displays the native caret. The contextual expansion experiment has neither a production query switch nor cross-resource authorization. Multiple spaces on one edge, additional referent kinds, promotion and Portal docking remain deferred.

## 11. Recommendations for PortalBlocks

The reusable parts of LiminalFrame are its disclosure and resize controls, scrollport, reduced-motion fold completion, cancellation of pending folds, focus handoff and occurrence-local working state. A small shared panel shell could accept content and lifecycle callbacks once a second implementation demonstrates the same behavior. Scope any preference key to the host resource and occurrence policy, and distinguish durable preferences from live focus.

Liminal content follows an owned authored relation. A Portal would project an existing target and must resolve its identity, permissions, change notifications and availability independently. A Semantic Drawer derives information and needs query cancellation and freshness. Keep those three responsibilities with their respective features. Opening or closing any of them is a presentation action. Build the first Portal against these contracts before extracting shared code.

## 12. Promotion and demotion design

Within one resource, prefer a single undoable placement move that preserves the authored container ID, content records, descendant annotations and entity bindings. Preserve incoming references by targeting that container after an ownership change. A promoted note could retain an explicit authored association whose destination now reveals principal content. Its marker and numbering policy would need a decision because today's navigator derives both from space membership. A second defensible policy is an explicit user choice to detach associations on promotion, with the old associations captured by Undo. Silently copying a note and deleting the old target would lose this choice.

Demoting principal content raises the inverse issue. Existing incoming links should still resolve. Product decisions include which former positions become source anchors, how a move changes reading order, and whether the former position should retain an authored pointer. A move between Page owners must review out-of-scope anchors, provenance changes and semantic deduplication. Define handling of dangling references and cycles, then verify the move and its inverse as bounded canonical operations. Cross-resource moves require a separate authority and identity design.

## 13. Changed files and reproduction

| Responsibility | Paths |
|---|---|
| Authored operations and evidence | `src/features/liminal/commands.ts`, `anchors.ts`, `src/block-tree/commands.ts`, `src/reactive-editor/editor.ts` |
| Occurrence UI, geometry and navigation | `src/features/liminal/navigator.tsx`, `presentation.ts`, `markers.tsx`, `view.tsx`, `view.css`, `marginal-layout.ts` |
| Knowledge and retrieval | `src/knowledge/facts-annotations.ts`, `src/retrieval/passages.mjs`, `store.mjs`, `experiments/liminal-spaces/expand-passages.mjs` |
| Validation | `src/features/liminal/liminal.test.tsx`, `src/knowledge-sqlite/liminal-spaces.test.ts`, `src/retrieval/service.test.mjs` |
| Real-browser harness | `scripts/benchmark-flint-typing-browser.mjs`, `scripts/qualify-liminal-flint.mjs`, `scripts/qualify-liminal-input.mjs` |

Run from the repository root with the project's dependencies and Chrome available.

```sh
npm run typecheck
node --test src/retrieval/service.test.mjs
./node_modules/.bin/vitest run --maxWorkers 2 --minWorkers 1 \
  src/features/liminal/liminal.test.tsx src/knowledge-sqlite/liminal-spaces.test.ts \
  src/knowledge-sqlite/saved-projection.test.tsx src/rendering/mutable-clipboard.test.tsx \
  src/block-tree/structural-performance.test.ts src/rendering/page-creation.test.tsx \
  src/rendering/minimal-type-extensibility.test.tsx

BENCHMARK_COMPACT=1 LIMINAL_MATRIX=200 BENCHMARK_OUTPUT=/tmp/flint-compact-200 \
  BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 node scripts/benchmark-flint-typing-browser.mjs
BENCHMARK_COMPACT=1 BENCHMARK_LIMINAL=1 LIMINAL_INPUT=1 BENCHMARK_OUTPUT=/tmp/flint-input \
  BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 node scripts/benchmark-flint-typing-browser.mjs
```

Use 10, 50 and 200 for populated runs. Set `BENCHMARK_COMPACT=0` for expanded text. For A, use a separate checkout at the revision in section 7, copy the benchmark harness and its qualifier modules into that checkout, make the same dependencies available and set `BENCHMARK_DOCUMENT_PATH` to the absolute path to the letter. Set `LIMINAL_MATRIX=0`. Add `LIMINAL_CONTROL_COUNT=200` for the source-annotation-only control. Use distinct output directories and reverse the load order on the second pass. Set `LIMINAL_PROFILE_FOLDED=1` with a populated fixture for the separate folded CPU diagnostic.
