# Mutable Material Grammar · Delivery 1

## Desktop result

Scroll can keep the same native Document open at two different exposures. In the desktop demonstration, one reader followed a Waypoint to the words “the name of the man in Lucca” in Michelangelo’s letter of 31 January 1507. The other Space kept the whole letter available for editing. Restoring the weighted roll recovered a 269-unit opening and a 174-unit reading offset. Saving the arrangement preserved the original occurrence, source binding and letter bytes. [Desktop evidence](docs/qualification/material-exposure/desktop.json)

[Watch the desktop interaction](docs/qualification/material-exposure/material-navigation.webp). The recording covers continuous exposure, keyboard cancellation, switching Spaces, opening a StickyTab on the closed roll, following the ribbon and applying a paperweight. The automated desktop run continues through editing, undo, save, close, reopen and portable-file verification.

| Partial opening | Document-owned note on the closed roll |
|---|---|
| ![Partially exposed letter in Scroll](docs/qualification/material-exposure/01-partial.png) | ![Reading notes accessible beside the furled letter](docs/qualification/material-exposure/02-furled-tab.png) |
| **Waypoint at reading focus** | **Weighted occurrence restored to its previous opening** |
| ![Lucca payment passage highlighted in its paragraph](docs/qualification/material-exposure/03-ribbon.png) | ![Open letter bearing its position lock](docs/qualification/material-exposure/04-weighted.png) |

## Controls and ownership

| Reader action | Effect and owner |
|---|---|
| Pull or push the lower roll | Changes the extent continuously in unscaled local units. The gesture previews the sheet height once per animation frame and commits one Space history step on release. Escape, pointer cancellation and lost capture discard the preview. Extending into an adjacent sheet gives the roll a dashed outline. |
| Use the focused roll | Up and Down adjust exposure by 16 units. Shift increases the step to 128. Home furls, End opens fully, and Enter or a click toggles the remembered opening. Surface actions also offer a reading window, full exposure and restoration. |
| Follow a passage ribbon | Resolves the existing document-owned marker and Waypoint, positions a compact reading window around the passage, and briefly highlights it through the editor’s temporary SVG ranges. Keyboard focus goes to the reading region. Clicking the text is an explicit editing action. |
| Return from a ribbon | Restores the preceding configuration for that occurrence. The shortcut belongs to the session. An explicitly saved reading can retain the Waypoint identity for re-resolution when the Space reopens. |
| Open a coloured edge tab | Uses the source’s tab identity, label, colour, order and native note subtree. The panel can open while the main letter has zero mounted flows. The open tab belongs to the occurrence’s session. Additional tabs and ribbons have overflow controls. |
| Apply a paperweight | Locks the occurrence’s origin. Keyboard and pointer movement are disabled, and the arrangement transaction checks collective moves atomically. Width, exposure, reading and editing remain available. The indicator and menu can release the lock. |

The default-enabled feature flag is `surfaceExposure`. The host-independent exposure contract represents the furled state and the last open extent, reading offset and optional Waypoint. Scroll supplies camera conversion, neighbour bounds, layout, controls and persistence. Extent, paperweight, camera zoom and the legacy constrained-scroll mode are separate fields or session values. A ribbon can temporarily add its target to an active Concertina fold in the same projection. Releasing it restores the prior fold if its owner has not since replaced it. [Exposure contract](src/features/material/exposure.ts) · [Scroll adapter](src/features/scrollspace/populated.tsx) · [Edge controls](src/features/scrollspace/material-edge.tsx) · [Concertina](src/runtime/concertina.ts)

## Migration, identity and manual saving

Opening a legacy Space leaves its file alone. A material edit that needs persistent fields raises the working manifest to version 9 and supplies the existing Tether and composition collections. New unrelated commands preserve that version floor. Undo can return to the exact previous manifest, including its previous schema and clean state. Legacy constrained papers keep their own viewport height. A closed roll remains a document-scroll with its existing occurrence ID and resource reference. [Manifest](src/features/scrollspace/manifest.ts) · [History and storage](src/features/scrollspace/resource.ts)

The saved Space owns material extent, the last committed reading position, optional Waypoint ID and translation lock. Manual Space Save also captures local scroll offsets for open reading windows. Pointer previews and ordinary scrolling make no persistent writes. Editor content and its undo history stay in the canonical document session. Source-linked Tethers retain their logical endpoints. A resolved endpoint hidden by exposure can draw at the rolled edge. A missing, inaccessible, retired or ambiguous Waypoint reports its resolution result without selecting another passage. [Waypoint resolution](src/features/scrollspace/research/waypoints.ts) · [Tether geometry](src/features/scrollspace/tether-geometry.ts)

The desktop harness runs the Mutable application at its normal entry point with production native and Space storage routers, a pending Cavern index and disposable files. The fixture preserves all 16 historical paragraphs in order and adds one StickyTab and one passage marker. The demonstration begins with a 360-unit reading window. Dragging the roll shortens it by 91 local units. Assertions cover pointer release and Escape, keyboard operation, reduced motion, ribbon focus, SVG highlight, editing and undo on the weighted sheet, re-resolution after an insertion inside the marked phrase in the other Space, independent arrangement undo/redo, IME composition cancellation and manual reopen. Portable Save As uses the production writer and reader with an origin-private filesystem handle supplied at the browser picker boundary. The check compares the complete decoded manifest and both file hashes. The operating system’s chooser is outside this automation. [Desktop harness](scripts/qualify-material-exposure.mjs) · [Portable file adapter](src/features/scrollspace/portable-space.ts)

## Performance qualification

The pilot matrix measures the same Library selection through the first successful text-flow click and two animation frames with the feature disabled and enabled. “Cold” means a fresh desktop page. “Warm” reopens the Space in that page. Both use the same native file admission path. Canvas and paper times are the first animation-frame observations of their DOM elements. Input times include browser automation. Frame percentiles cover each entire opening sample. The machine, Vite development build and browser scheduler influence these observations. [Raw matrix](docs/qualification/material-exposure/matrix.json) · [Harness](scripts/benchmark-material-exposure.mjs)

Each pair is **feature off / on**. Times are milliseconds. Element and native Range reads, cache builds and hits, hydration requests, session counts and heap for each run are in the raw matrix.

| Occurrences and source | State | Canvas / paper frame¹ | Usable input | Frame p95 | Frame p99 | Element reads | Mounted flows |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 · shared | cold | 46 / 26 | 499 / 195 | 67 / 33 | 83 / 33 | 28 / 28 | 8 / 8 |
| 1 · shared | warm | 16 / 10 | 152 / 146 | 33 / 17 | 33 / 17 | 28 / 28 | 8 / 8 |
| 20 · shared | cold | 38 / 26 | 224 / 196 | 67 / 50 | 67 / 50 | 54 / 54 | 16 / 16 |
| 20 · shared | warm | 17 / 22 | 170 / 175 | 50 / 50 | 50 / 50 | 54 / 54 | 16 / 16 |
| 20 · distinct | cold | 27 / 27 | 180 / 218 | 33 / 33 | 33 / 33 | 33 / 33 | 9 / 9 |
| 20 · distinct | warm | 11 / 11 | 146 / 147 | 17 / 17 | 17 / 17 | 33 / 33 | 9 / 9 |
| 100 · shared | cold | 36 / 39 | 220 / 209 | 50 / 67 | 50 / 67 | 54 / 54 | 16 / 16 |
| 100 · shared | warm | 25 / 14 | 161 / 184 | 33 / 50 | 33 / 50 | 54 / 54 | 16 / 16 |
| 100 · distinct | cold | 38 / 37 | 206 / 189 | 33 / 33 | 33 / 33 | 33 / 33 | 9 / 9 |
| 100 · distinct | warm | 25 / 11 | 144 / 146 | 17 / 17 | 17 / 17 | 33 / 33 | 9 / 9 |
| 1 · 1,000 paragraphs | cold | 24 / 40 | 2463 / 4126 | 17 / 17 | 1367 / 50 | 55 / 55 | 10 / 13 |
| 1 · 1,000 paragraphs | warm | 36 / 26 | 1690 / 1838 | 17 / 17 | 550 / 617 | 55 / 55 | 13 / 13 |

¹ Canvas and paper first appeared in the same sampled frame in every run. The 1,000-paragraph cold pilot took 4.13 seconds to accept the first click, compared with 2.46 seconds for the control. It mounted three additional flows at that sample. Long-document startup needs further profiling.

The repeated-release test typed into the 1,000-paragraph source, then cycled one fixed reading window 24 times. Every furled sample had zero body flows and zero body sessions. The native binding remained dirty and the exact edited canonical record and repository revision survived every cycle. All 24 restored windows had the same first paragraph, offset and height. In the final eight samples the post-GC JavaScript heap ranged from 148.29 to 148.43 MB. Listener counts ranged from 441 to 448 and DOM node counts from 15,713 to 15,748. Between the first and last restored samples the geometry cache recorded 299 additional hits and 0 builds. These samples bound retention over the measured interval. [Cycle data and typing counters](docs/qualification/material-exposure/matrix.json)

Profiling an earlier run found that probing a long-lived projection for a temporary occurrence key allocated a Solid dependency on each lookup miss. Mounted rows also subscribed to absent keys in selection and decoration stores. The editor now reads a known owner's projection, and short-lived per-key observers are released when their last consumer unmounts. The bounded-work tests check unrelated row updates, a distant paragraph's annotation reads, repository snapshots and API requests during typing. [Occurrence-state implementation](src/runtime/occurrence-record.ts) · [Regression](src/runtime/occurrence-record.test.ts)

Flint ran the same 40 input events on the same eight-paragraph document with 1,000 unopened vault entries. The initial baseline preceded the shared-editor changes. Two further pairs ran consecutively against the investigation commit `4ca6024` and the finished working tree. The final pair ran the pilot first. Every run restored its source and recorded 40 status reads, zero snapshots, zero worker starts and zero service requests. [Flint measurements](docs/qualification/material-exposure/flint.json)

| Flint run | Sync median | Sync p95 | Input-to-frame median | Input-to-frame p95 |
|---|---:|---:|---:|---:|
| Initial baseline | 12.6 ms | 23.5 ms | 38.6 ms | 100.3 ms |
| After implementation | 12.8 ms | 20.1 ms | 41.7 ms | 684.2 ms |
| Repeat control | 7.9 ms | 10.3 ms | 24.9 ms | 29.7 ms |
| Repeat pilot | 7.9 ms | 15.0 ms | 24.9 ms | 88.4 ms |
| Reverse order, pilot first | 8.1 ms | 17.1 ms | 24.9 ms | 115.4 ms |
| Reverse order, control second | 8.6 ms | 14.8 ms | 27.4 ms | 143.4 ms |

The long frame tail varied substantially between browser runs, including a 684 ms p95 in the first post-change sample. The first two pilots had higher input-to-frame p95 than their controls. In the reverse-order pair the pilot p95 was lower by 28 ms. The direction changed with run order, and these measurements do not establish a consistent feature effect. Interactive frame latency is an open qualification item for Delivery 2.

The earlier acquisition run ended at a de-selected picker row after 3 element reads. Its successful counterpart continued through document admission and mounted 30 flows before finishing at 97 reads. We instrumented the current desktop at picker confirmation and compared Enter with the Add selected command on the same historical file and mounted-flow endpoint. Each method mounted 16 flows and recorded 50 paper reads and 2 surrounding desktop reads after confirmation. The paired search interval recorded 0 element reads for Enter and 0 for Add selected. The earlier recording has no per-element breakdown for its 94-read difference. [Paired attribution](docs/qualification/material-exposure/acquisition-layout.json) · [Earlier investigation](MUTABLE_MATERIAL_GRAMMAR_INVESTIGATION.md)

## Reproduction

Use the project dependencies, an installed Chrome and Playwright Core resolvable from Node. Set `PLAYWRIGHT_MODULE` to the absolute path of its `index.mjs` if it is installed outside the project. Each browser command uses an isolated temporary store. Run timing commands sequentially.

```sh
npm run typecheck
./node_modules/.bin/vitest run --maxWorkers=2 --minWorkers=1 src/features/scrollspace src/features/portals src/runtime/occurrence-record.test.ts src/runtime/concertina.test.tsx src/runtime/annotation-range-events.test.ts src/runtime/range-annotations.test.ts src/rendering/annotation-range-events.test.tsx src/rendering/compact-production.test.tsx src/rendering/standoff-editor-view.test.tsx src/rendering/cross-block-selection.test.tsx src/rendering/block-selection.test.tsx src/rendering/mutable-clipboard.test.tsx src/input/selection-gestures.test.ts src/persistence/native-session.test.ts server/workspace-store.test.ts
SPACE_LIFECYCLE_PROOF=material BENCHMARK_HEADED=1 BENCHMARK_OUTPUT=/tmp/material-desktop node scripts/qualify-persistent-space.mjs
SPACE_LIFECYCLE_PROOF=material MATERIAL_MATRIX=1 MATERIAL_CYCLES=24 BENCHMARK_OUTPUT=/tmp/material-matrix node scripts/qualify-persistent-space.mjs
BENCHMARK_VAULT_SIZE=1000 BENCHMARK_OUTPUT=/tmp/material-flint node scripts/benchmark-flint-typing-browser.mjs
```

Both TypeScript projects passed. The focused suite passed all 295 tests in 24 files, covering client and server admission, Space history, native persistence, Waypoint resolution, selection, annotations, clipboard and bounded editor work. The full Flint native-session test reached its 20-second timeout once while desktop and type checks ran concurrently. Running the same suite on its own passed without changing its timeout.

## Limits and Delivery 2

- The material controls apply to whole native document-scroll occurrences. Previously cut spatial Sections retain their own cut, join and restoration controls. Interaction between a new exposure and an existing magnetic join needs its own design and qualification.
- The single roll exposes one continuous window. Ribbons can target different passages in succession. Simultaneous disjoint authored readings, two-ended exposure, Stack modalities and transport remain future work.
- At cold start a fully furled occurrence may need to hydrate its canonical source for native tabs and passage resolution. Its closed body can remain unmounted. Full-document natural height can be estimated until the first measured opening.
- The browser run uses macOS Chrome with pointer and keyboard automation. It exercises the composition protocol and reduced-motion preference. Physical touch, a mobile on-screen keyboard and screen-reader interaction need separate device testing.
- The storage and identity contract is available for Delivery 2 design. Carry the paired input and repeated-release checks forward when adding collections. Collection membership, ordering and modality require their own implementation and qualification.
