# Mutable Material Grammar · Delivery 2

## Desktop result

Three Michelangelo letters from January and February 1507 became a named collection in Scroll. A reader followed the Lucca payment ribbon, edited the January letter, turned to another letter, and saw the unsaved change again in a second Space. All four modalities retained the same collection ID. Extracting a letter, undoing and redoing the extraction, then saving and reopening preserved the two remaining members in their new order. The original letter file remained byte-identical. [Desktop recording](docs/qualification/material-collections/collection-navigation.webp) · [Recorded identities](docs/qualification/material-collections/desktop.json)

| Stack | Carousel |
|---|---|
| ![Stack of Bologna correspondence](docs/qualification/material-collections/Stack.png) | ![Bologna letter between its carousel neighbours](docs/qualification/material-collections/Carousel.png) |
| **Flipbook** | **Rolodex** |
| ![Sequential letter with a page-turn corner](docs/qualification/material-collections/Flipbook.png) | ![Rolodex with a searchable native index and projecting card labels](docs/qualification/material-collections/Rolodex.png) |

## Collection ownership and interaction

The Space owns the collection ID, name, ordered occurrence IDs, foreground occurrence and modality. Each occurrence continues to own its spatial and exposure configuration and references its original resource. The common collection contract handles membership, order, naming, foreground selection, modality and extraction. Scroll validates compatibility, chooses positions and commits one arrangement-history entry per action. The default-enabled feature flag is `materialCollections`. It enables creation. Existing saved collections remain readable and operable. [Shared contract](src/features/material/collection.ts) · [Scroll operations](src/features/scrollspace/collection-operations.ts) · [Manifest](src/features/scrollspace/manifest.ts)

- Choose **Create Stack…** in a whole paper’s surface menu, select occurrences and name the Stack. Opening the collection name gives access to rename, append, reorder and extract. Grouping brings the selected papers to the first member’s origin. Extracting places the same occurrence beside the remaining collection. Extracting the last member releases it in place.
- Another occurrence of a resource comes from Scroll’s existing placement command. Creating and saving a canonical document still uses its native workflow. Grouping, extraction and emptying a collection leave the underlying resources in place. Two occurrences of the same source have separate display identities.
- The Stack’s paper edges and member counter show depth. The counter opens a preview of another letter, including its opening text. An explicit peek can hydrate that one source. The Carousel exposes neighbouring letter edges. The Flipbook turns one complete document per leaf. The Rolodex provides a title-sorted index with keyboard type-ahead and access to nearby cards. All four retain the same order for previous and next. Navigation uses buttons and native form controls. Changes take effect without animation.
- The grip moves the whole collection by pointer or arrow keys. Pointer previews stay local until release. A paperweight blocks collection movement regardless of which member is in front. Grouping or extracting a weighted occurrence requires removing its weight. Foreground selection, modality changes and document editing remain available. [Controls](src/features/scrollspace/collection-controls.tsx) · [Arrangement tests](src/features/scrollspace/collections.test.ts)

## Dormancy and document features

| State | What Scroll retains or does |
|---|---|
| Presence | Every member has its original manifest occurrence, resource binding and order. |
| Exposure | The member retains its own opening, offset and optional Waypoint. The collection determines which occurrence can present its body on the desk. |
| Activation | Only the foreground member enters the existing viewport and projection admission machinery. A furled, offscreen or low-detail foreground can still have no editing surface. |
| Hydration | A native source can remain resident after its projection is released. Dirty content and its native binding survive turning the leaf. Cold members become available on demand. |
| Focus | Turning a leaf returns keyboard focus to collection navigation. The reader can separately follow a ribbon or explicitly activate native text editing. |

Foreground papers use the existing roll, edge tabs, Waypoint resolver, temporary SVG highlight and editor. A dormant Tether endpoint receives a collection-edge indicator. It identifies the dormant occurrence and keeps the original logical target for later resolution. A session-owned Concertina fold can suspend its placement references and restore them on the next projection. A replacement owner or an invalid text range supersedes the suspended reading. The fold is transient. [Scroll presentation](src/features/scrollspace/populated.tsx) · [Tether geometry](src/features/scrollspace/tether-geometry.ts) · [Concertina qualification](src/runtime/concertina.test.tsx)

## History, saving and admission

Version 10 adds the collection table. Opening a legacy Space alone retains its existing version and clean state. A collection edit upgrades the working manifest. Client and server use the same decoder. It rejects duplicate ownership, unknown or incompatible members, absent foregrounds, conflicting origins and ID collisions. A failed operation publishes no partial state. Cancelling the create dialog leaves the arrangement untouched. Explicit Space Save captures reading offsets as before. The desktop test reads the managed file back, closes and reopens the Space, then writes a portable file with the production adapters and verifies its manifest and hash. Scroll opens that file through **Open Space…** and writes a second file through **Save Space as…** after an eight-unit reading adjustment. The full manifest comparison verifies the new live reading offset and the original portable file’s contents. The portable check supplies browser filesystem handles at the OS picker boundary. [Space session](src/features/scrollspace/resource.ts) · [Portable adapter](src/features/scrollspace/portable-space.ts) · [Desktop scenario](scripts/qualify-material-collections.mjs)

The distinct-source benchmark exposed a history interaction. Cold native admission normally records the newly loaded document in repository history. For a collection’s verified append of fresh records to the object bank, the repository keeps independent compact text splices above that admission and retains an independent text redo branch. Undo can therefore restore the earlier text while the newly opened document remains available. Structural changes and conflicting records retain their existing ordering. Native admission remains reversible. Unit tests exercise undo and redo before and after hydration, and the browser repeats the edit across distinct letters. [Native admission regression](src/persistence/compact-native.test.ts) · [Repository implementation](src/block-tree/repository.ts)

## Qualification

Both TypeScript projects and all **147 tests in 20 files** passed. The headed desktop run recorded four modality screenshots, exercised real native text input and undo, and completed with zero page errors. The browser qualification also tested cancelled creation, a locked background member, an unsaved canonical edit visible in two Spaces, a dormant Tether, Waypoint navigation, reordering, extraction, and file admission. [Desktop test](scripts/qualify-material-collections.mjs)

### Collection sizes and release

Five production cases opened the same historical foreground letter. The desktop and its source resolver were live. “Usable” ends after a successful click in the text flow and two animation frames. Each row contains one timing sample. Each of the four multi-member cases also typed into the foreground with zero repository snapshots and zero native opens during that edit. Each case had one native open, one document session and two projections including the workspace. Hydration counts describe native editor admission. The resolver also checks filesystem identities. [Raw runs, frames and release samples](docs/qualification/material-collections/collections.json) · [Browser harness](scripts/benchmark-material-collections.mjs)

| Members | Sources | First sheet frame | Usable input | Mounted flows | Geometry builds / hits at open | Post-GC heap | Nodes / listeners |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | Shared | 25 ms | 194 ms | 8 | 8 / 0 | 14.93 MB | 2,661 / 331 |
| 20 | Shared | 42 ms | 161 ms | 8 | 8 / 0 | 14.85 MB | 2,661 / 331 |
| 20 | Distinct | 25 ms | 162 ms | 8 | 8 / 0 | 14.91 MB | 2,661 / 331 |
| 100 | Shared | 26 ms | 162 ms | 8 | 8 / 0 | 14.91 MB | 2,661 / 331 |
| 100 | Distinct | 42 ms | 195 ms | 8 | 8 / 0 | 15.02 MB | 2,661 / 331 |

The two 100-member cases each turned away and back 24 times, changing modality between turns. Each return verified the original dirty document and exact edited canonical record. Each multi-member case also extracted and restored a member three times. The Rolodex exposes 100 native index options, which increases the browser’s DOM count while it is open. Retention comparisons therefore use the last three samples **of each modality** within the final 12 cycles. The same-modality heap, node, listener and projection limits passed in both cases.

| 100 members | Release and activate next, median | Reactivate edited member, median | Switch modality, median | Navigation frame p95 / p99 | Final 12 heap range | Largest same-modality spread in nodes / listeners |
|---|---:|---:|---:|---:|---:|---:|
| Shared | 102 ms | 100 ms | 32 ms | 16.8 / 33.3 ms | 16.83–17.09 MB | 0 / 0 |
| Distinct | 74 ms | 100 ms | 32 ms | 16.8 / 33.3 ms | 16.83–17.11 MB | 0 / 0 |

### Long-document startup

Six fresh production desktop pages alternated Delivery 1 exposure off and on with the same 1,000-paragraph file. The server and browser process were shared across page loads. The first run can include process warming. Times include instrumentation. Portion timings are inclusive and overlap. Solid computation allocation measures creation overhead only. Native opening includes awaiting returned bytes, verification and admission. Geometry for a roll drag is requested on interaction. The timing window ends at usable input. [Stage counts, Chrome events and timings](docs/qualification/material-collections/startup.json) · [Instrumentation](scripts/material-collection-profile.mjs)

| Pair | Exposure off → usable | Exposure on → usable | Off / on final flows | Off / on flow constructions |
|---|---:|---:|---:|---:|
| 1 | 2621 ms | 2245 ms | 13 / 13 | 21 / 21 |
| 2 | 2328 ms | 2261 ms | 13 / 13 | 21 / 21 |
| 3 | 2219 ms | 2312 ms | 13 / 13 | 21 / 21 |

| Stage | Off median | On median | Off / on median calls |
|---|---:|---:|---:|
| Native source open including hydration | 1660.00 ms | 1675.00 ms | 1 / 1 |
| Native wire parsing | 68.20 ms | 73.90 ms | 1 / 1 |
| Decode and validation | 394.10 ms | 402.20 ms | 1 / 1 |
| Canonical admission | 681.30 ms | 688.80 ms | 1 / 1 |
| File binding | 0.10 ms | 0.10 ms | 1 / 1 |
| Natural-height estimate | 0.00 ms | 0.00 ms | 11 / 11 |
| Rolled-edge construction | 0.00 ms | 0.10 ms | 0 / 1 |
| Gesture capacity geometry | 0.00 ms | 0.00 ms | 0 / 0 |
| Edge-tab discovery | 0.00 ms | 0.50 ms | 0 / 2 |
| Solid dependency creation | 3.70 ms | 3.30 ms | 11645 / 11663 |
| Projection construction | 58.90 ms | 61.50 ms | 2 / 2 |
| Annotation style compilation | 0.30 ms | 0.20 ms | 21 / 21 |
| Annotation SVG styles | 0.00 ms | 0.10 ms | 26 / 26 |
| Native flow construction | 117.50 ms | 113.10 ms | 21 / 21 |
| Chrome main-thread Layout | 36.39 ms | 25.09 ms | 50 / 50 |
| Chrome main-thread Paint | 19.37 ms | 19.57 ms | 17 / 16 |

The stage counts isolate the expensive common path. Both configurations parsed and admitted the source once and built two projections. The tab inventory reads the root’s direct children at admission and now observes structural changes without keeping reactive subscriptions on every paragraph. A real keystroke in the long source recorded zero new tab inventories, distant annotation reads, repository snapshots and native opens in all six samples. The original 4,126 ms observation had no stage trace, so its individual stall cannot be attributed retrospectively. The new samples provide no evidence that three additional live flows caused that result. The whole-source decoder, validator and verified hydration still account for substantial time before the first input. [Tab inventory](src/features/scrollspace/edge-tab-inventory.ts) · [Bounded-work regression](src/features/scrollspace/edge-tab-inventory.test.ts)

### Flint interactive latency

Four production runs alternated the pre-Delivery-1 investigation revision `4ca6024` and the candidate with the same eight-paragraph letter, 1,000 other vault entries, and 160 alternating insert/delete events per run. Each run also exercised a real Chrome input and undo. Post-handler time includes queued work and waiting for the next animation frame. Layout and Paint are main-thread Chrome trace durations across the sample. The animation-frame callback precedes physical presentation. [Raw input samples and trace totals](docs/qualification/material-collections/flint.json) · [Control 1 trace](docs/qualification/material-collections/control1.trace.json.gz) · [Pilot 1 trace](docs/qualification/material-collections/pilot1.trace.json.gz) · [Control 2 trace](docs/qualification/material-collections/control2.trace.json.gz) · [Pilot 2 trace](docs/qualification/material-collections/pilot2.trace.json.gz)

| Run | Handler median / p95 | Post-handler to rAF p95 | Input-to-rAF median / p95 | Layout total | Paint total |
|---|---:|---:|---:|---:|---:|
| control1 | 6.5 / 10.3 ms | 50.2 ms | 21.1 / 66.7 ms | 946 ms | 190 ms |
| pilot1 | 8.0 / 10.9 ms | 52.5 ms | 27.6 / 61.4 ms | 1139 ms | 231 ms |
| control2 | 5.4 / 7.5 ms | 16.5 ms | 18.3 / 24.7 ms | 763 ms | 157 ms |
| pilot2 | 6.3 / 9.3 ms | 35.1 ms | 20.4 / 47.4 ms | 898 ms | 183 ms |

Every run restored the source, with 160 status reads, zero repository snapshots, worker starts and service requests. The candidate’s changes in frame p95 were -5.3 ms, +22.7 ms relative to the preceding controls. The 684.2 ms p95 from Delivery 1 did not recur in these production traces. A trace of that original outlier is unavailable. Browser layout and waiting after the handler both contribute to the measured tail. This single-machine sequence does not establish interactive parity or identify the historical stall.

A second alternating sequence used the accepted Delivery 1 revision `d438036` as the control. This comparison isolates the Delivery 2 changes more closely. Both builds ran the same 160-event workload with the same vault, four times in total. [Raw direct comparison](docs/qualification/material-collections/flint-d1/flint.json) · [Direct control 1](docs/qualification/material-collections/flint-d1/control1.trace.json.gz) · [Direct pilot 1](docs/qualification/material-collections/flint-d1/pilot1.trace.json.gz) · [Direct control 2](docs/qualification/material-collections/flint-d1/control2.trace.json.gz) · [Direct pilot 2](docs/qualification/material-collections/flint-d1/pilot2.trace.json.gz)

| Direct pair | Handler p95, D1 / D2 | Input-to-frame p95, D1 / D2 | Layout total, D1 / D2 | Paint total, D1 / D2 |
|---|---:|---:|---:|---:|
| 1 | 9.2 / 12.1 ms | 29.6 / 77.9 ms | 949 / 1181 ms | 196 / 233 ms |
| 2 | 8.7 / 9.6 ms | 25.3 / 40.3 ms | 879 / 970 ms | 179 / 192 ms |

Both direct Delivery 2 samples had a slower frame p95 than the preceding Delivery 1 samples (29.6 to 77.9 ms and 25.3 to 40.3 ms). Total main-thread layout and paint time also rose in both pairs. In the slowest eight inputs of the first Delivery 2 sample, median input-to-frame time was 129.6 ms and median synchronous handling was 11.8 ms. The union of traced main-thread layout, style, paint, prepaint, microtask, function, animation-frame and GC intervals after the dispatch covered a median of 22.9 ms. Time outside those captured categories cannot be assigned to a specific cause. Ordinary Flint typing uses none of the collection controls or cold-member admission logic. These measurements document a latency risk and do not establish its cause. Keep interactive qualification open.

## Reproduction

Run from the repository with project dependencies, Chrome, and Playwright Core installed. If Playwright Core is installed outside the project, set `PLAYWRIGHT_MODULE` to its absolute entry point. The harnesses use disposable stores. Timing runs should execute sequentially. The production Space build instruments named stages only for qualification. A fresh run with `MATERIAL_BUILD` unset builds current sources. A previously compiled build directory can be supplied for repeated runs on the same revision.

```sh
npm run typecheck
./node_modules/.bin/vitest run --maxWorkers=2 --minWorkers=1 src/features/scrollspace src/features/portals src/persistence/compact-native.test.ts src/persistence/native-resource.test.ts src/persistence/native-session.test.ts src/block-tree/record-batch.test.ts src/runtime/concertina.test.tsx src/rendering/compact-production.test.tsx server/workspace-store.test.ts
SPACE_LIFECYCLE_PROOF=material MATERIAL_COLLECTIONS=desktop BENCHMARK_HEADED=1 BENCHMARK_OUTPUT=/tmp/collections-desktop node scripts/qualify-persistent-space.mjs
NODE_OPTIONS=--max-old-space-size=6144 SPACE_LIFECYCLE_PROOF=material MATERIAL_COLLECTIONS=matrix MATERIAL_PRODUCTION=1 BENCHMARK_OUTPUT=/tmp/collections-matrix node scripts/qualify-persistent-space.mjs
BENCHMARK_OUTPUT=/tmp/collections-flint node scripts/qualify-material-typing.mjs
MATERIAL_TYPING_BASELINE=d438036 BENCHMARK_OUTPUT=/tmp/collections-flint-d1 node scripts/qualify-material-typing.mjs
```

## Limits and next delivery

- Scroll supports whole native document-scrolls in a single collection. Nested collections, magnetically joined Sections, independent authored collections and physical touch qualification remain future work. The desktop run covers Chrome, pointer, keyboard, reduced motion and focus. Screen readers and mobile devices need separate testing.
- The initial peek searches the opening portion of the source for readable text. It reports an unavailable excerpt when that bounded search finds none. One foreground editor per visible collection and light neighbour/index representations cover the four initial modalities.
- Native admission still validates the complete canonical resource, and a newly created structural projection walks its descendants even when only a few text flows mount. Profiling a lazy structural projection is a separate candidate for long-document startup. This delivery keeps the existing text rendering and LOD model. [Projection construction](src/block-tree/projection.ts)
- Metadata and hydrated canonical sources have different costs. The retention run repeatedly revisited two members of each 100-member collection. A session that explicitly opens 100 distinct documents can retain more native content. The results apply to the measured working set.
- Carry the existing source-admission, text undo/redo, and fixed-modality retention checks into the next delivery. Profile verified native hydration before expanding cold-start work, and collect headed input-to-paint evidence on a second machine before promising interactive latency parity.
