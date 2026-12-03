# Scroll arrival and filesystem implementation

Opening Scroll now produces a working transient canvas. The desktop launch and the standalone `/scroll` route use the existing Space session, camera and renderer. The standalone route is also linked from Cavern setup. It can browse, place, save and reopen granted material with the managed backend unavailable. The default-on `scrollArrival` flag requires the existing Scroll, persistent Space and populated Space features.

## Delivery and ownership

| Area | Implemented behaviour and boundary |
|---|---|
| Arrival | An untouched canvas is clean. Begin exploring dismisses welcome and focuses that canvas. An ordinary reveal preserves the active tab. Discovery starts on an explicit acquisition or saved-Space operation. Optional recent restore checks identity and leaves the canvas available on failure. |
| Temporary work | Placement and arrangement changes stay in session memory until explicit Save. Save retains Space and occurrence IDs. Discarding the arrangement leaves edited source documents under their own save owner. |
| Filesystem | The material browser uses device-granted file and directory handles, folder uploads and file inputs. It shallowly enumerates the current folder. Recursive and multi-location filename/path search are explicit and cancellable. Desktop, Documents and Downloads use the platform picker. Home, drives and removable volumes are reached through the OS chooser. Pins and retained grants are device-local. |
| Managed files | Two read-only routes list a single directory and read a selected supported file under the existing server root and session fence. Directory enumeration skips hidden entries and symlinks. Native Open retains canonical identity, byte hash, relocation, pending-generation and dirty-binding checks. Cold logical native references still require the existing identity resolver. |
| Materials | Linked text, Markdown, PDF, images, audio and video keep their originals. Browser-granted native files render a read-only text view. Managed native files use the existing editable surface and card. Managed Markdown conversion explicitly creates a new native Document. Availability and codec errors stay on the affected surface. |
| Placement | Multi-folder selection preserves order. Mixed valid and unsupported selections disclose failures before committing the accepted subset. Native and internal drops use the camera transform. A confirmed batch checks occupied bounds, snaps to the configured grid and creates one spatial history entry. Media has reserved bounds. |
| Working chrome | Scroll opts into shared mineral-white and graphite colour roles. The toolbar uses existing viewport and surface bounds. Inspector position and presentation are device preferences. Hover is temporary, and neither panel resizing nor docking changes the arrangement. Authored document styling remains independently controlled. |
| Deferred | Delivery C owns the searchable grid/list Library, faithful thumbnails, semantic result navigation, full passage/multi-selection controls and the editable Mozart example. Delivery D is the separate composition-plan experiment. Persistent recovery of temporary inquiries is also deferred. |

The shared theme, standalone entry, shell, browser, grant store, linked reader, placement transaction, Inspector and native router are the changed production boundaries. The native session also marks an imported Markdown candidate dirty and verifies the physical native bytes on selected admission. [Standalone entry](src/features/scrollspace/standalone.tsx) · [Shell](src/features/scrollspace/application.tsx) · [Material browser](src/features/scrollspace/material-browser.tsx) · [Grant boundary](src/features/scrollspace/material-files.ts) · [Placement](src/features/scrollspace/material-placement.ts) · [Renderer](src/features/scrollspace/populated.tsx) · [Inspector](src/features/scrollspace/inspector-frame.tsx) · [Server](server/native-document-store.mjs) · [Shared colours](src/theme/marmoreal.css) · [Control parity](docs/design/scroll-arrival/controls.md)

## Persistence

Existing v1–v7 files retain their read path. Adding linked material produces an in-memory v8 arrangement. Only explicit Save writes it. Each linked resource records a logical ID, format, display name and SHA-256. A managed resource can also carry a relative location hint. File handles are stored separately in IndexedDB. A restored handle must still be readable, and a selected replacement must match the recorded contents. Source bytes, file grants and absolute device paths are excluded from the manifest.

Explicit portable Save checks the original file generation and uses the browser writer. A conflicting external replacement survives the attempted save. Save Space as allows a new destination. With download-only browsers the user receives a copy and the current arrangement retains its prior binding and dirty state. The managed save protocol and split source saves continue to apply inside a Cavern. [Manifest decoder](src/features/scrollspace/manifest.ts) · [Space session](src/features/scrollspace/resource.ts) · [Portable save](src/features/scrollspace/portable-space.ts)

## Application screenshots

| Experience | Actual application captures |
|---|---|
| First arrival | [Welcome](docs/qualification/scroll-arrival/welcome.png) · [Pristine canvas](docs/qualification/scroll-arrival/empty.png) |
| Acquisition | [Ordinary folder before Cavern setup](docs/qualification/scroll-arrival/ordinary-folder-standalone.png) · [Accumulated selection](docs/qualification/scroll-arrival/selection.png) |
| Index independence | [Updating](docs/qualification/scroll-arrival/index-updating.png) · [Index needs attention](docs/qualification/scroll-arrival/browsing-retrieval-offline.png) |
| Populated Space | [Linked material](docs/qualification/scroll-arrival/placed.png) · [Managed document and contextual controls](docs/qualification/scroll-arrival/managed-context.png) · [Floating Inspector](docs/qualification/scroll-arrival/inspector.png) · [Compact window](docs/qualification/scroll-arrival/compact-populated.png) |
| Recovery | [Locate a missing original](docs/qualification/scroll-arrival/recovery-compact.png) · [Save conflict](docs/qualification/scroll-arrival/save-conflict.png) · [Failed restore](docs/qualification/scroll-arrival/restore-failure.png) |

## Measurements

The interleaved comparison used headless Chrome 158 on an Apple M1, macOS 27.2.1. The fixture used the production desktop, native and Space routers with disposable copies of Michelangelo letters. Thirty fresh-page trials alternated feature settings over 1, 10 and 100 occurrences, with both shared and distinct sources for 10 and 100. Browser caches could carry over between trials. The timing starts at desktop invocation and excludes application bundle download. The previous launch reaches its Library, while the new launch reaches an interactive canvas. Opening a saved Space subsequently includes native identity discovery in both settings.

Values are median / p95 in milliseconds. Each side has 15 launch trials and five large-directory acquisition trials. For the three observations in each source-count cell, nearest-rank p95 equals the slowest observation.

| Operation | Previous path | Arrival enabled |
|---|---:|---:|
| Desktop invocation to initial destination | 56.5 / 141.1 | 38.7 / 122.5 |
| Saved arrangement to first editable paragraph, 1 source | 2829.9 / 3966.0 | 4074.0 / 5655.6 |
| Saved arrangement to first editable paragraph, 10 occurrences of one source | 1850.8 / 5029.8 | 3121.6 / 3891.6 |
| Saved arrangement to first editable paragraph, 10 distinct sources | 1821.8 / 1874.7 | 1860.2 / 1874.4 |
| Saved arrangement to first editable paragraph, 100 occurrences of one source | 1844.9 / 1858.0 | 1851.8 / 1876.9 |
| Saved arrangement to first editable paragraph, 100 distinct sources | 1855.9 / 1877.0 | 1883.0 / 1916.8 |
| Pan through two frames | 39.7 / 55.7 | 37.1 / 57.8 |
| Zoom through two frames | 32.4 / 52.1 | 33.0 / 51.4 |
| Open acquisition to search field | 31.8 / 92.4 | 28.2 / 51.1 |
| Open acquisition to first usable row | 71.8 / 128.9 | 41.4 / 59.7 |
| Select native file to first editable paragraph | 72.0 / 161.6 | 85.1 / 87.3 |

All 15 enabled launches made zero API requests before the canvas appeared. Each legacy launch requested the default folder and Library listing. The new search field received focus in all five trials. Camera samples made 2–2 element geometry reads per pan/zoom pair and triggered zero source discovery requests. Recursive filename search took 69.4 / 72.5 ms. Time to all 24 decoded images was 103.3 / 129.5 ms.

Cold saved-Space opens remained the slow operation. The three single-source observations varied considerably, and the enabled median was higher. These measurements support the arrival and acquisition improvements but do not demonstrate faster saved-Space resolution. A native document and linked text batch took 250 ms in the managed journey.

The large-directory fixture contained 1,000 files under ten folders. The explicit recursive search returned ten known matches. Twenty-four densely overlapping linked images rendered with zero native editor flows. Camera samples measured a scripted pan and zoom over two animation frames. The benchmark counted geometry reads and API requests. These timings include browser scheduling and automation overhead. They do not establish physical display latency or hardware trackpad performance. [Interleaved trials](docs/qualification/scroll-arrival/managed.json) · [Large directories and dense media](docs/qualification/scroll-arrival/acquisition.json) · [Phase A baseline](docs/design/scroll-arrival/observations.json)

Flint used a real native letter and 1,000 unopened catalog entries. Four 40-input trials used closed/open/open/closed order. Synchronous median/p95 milliseconds were 9.6/13.8, 9.5/11.9, 9.4/10.6 and 8.7/10.7. Each trial restored the original text, made zero acquisition requests and took zero repository snapshots. The earlier Phase A trial measured 6.9/19.2 ms. The first two current frame samples had long scheduling tails, with p95 values of 464 and 661 ms. Later p95 values were 33 and 31 ms. A foreground hardware run is needed to interpret those tails. [Flint trials](docs/qualification/scroll-arrival/flint.json)

The same four typing trials also ran while the production SQLite knowledge host rebuilt a disposable collection of 32 native letters. Each sweep completed, with 0.87–2.27 seconds overlapping the measured input. Synchronous median/p95 values in closed/open/open/closed order were 9.7/14.6, 8.5/11.1, 9.5/10.2 and 6.8/10.3 ms. Every trial recorded zero snapshots and zero acquisition requests. [Concurrent indexing trials](docs/qualification/scroll-arrival/flint-indexing.json)

## Qualification and limits

The production client and server built successfully. TypeScript passed both projects, and the final targeted Vitest run passed all 100 tests in 12 files.

- Standalone Chrome placed files selected across folders with zero API requests. Reloading a file-input-backed arrangement required explicit Locate. A verified original restored the reading surface. A mixed batch accepted the supported subset once and retained the failed item for retry. Chrome also rendered a local nine-page PDF, WAV audio, MP4 video and a native letter in read-only mode. [Standalone checks](docs/qualification/scroll-arrival/standalone.json)
- The browser-handle journey used real origin-private file and directory handles supplied at the OS chooser boundary. It exercised internal drag, native file-drop dispatch, explicit save, reopening from IndexedDB, an external write, failed restoration, Retry and New Space. A compact forced-colours layout at 200% CSS zoom kept the dialog contents within its scrollable width. [Handle checks](docs/qualification/scroll-arrival/grants.json)
- Two saved Spaces with the same principal Document produced the associated-Space chooser. Opening the selected Space and handing the letter to Flint restored the tested caret offset. [Handoff check](docs/qualification/scroll-arrival/handoff.json)
- Selected managed admission succeeded beside a nested Mutable root with discovery and retrieval unavailable. Real server tests exercised read-only enumeration, regular file reads, symlink rejection, hidden metadata and no writes on browse. The index screenshots used the production Cavern status UI with controlled provider responses. [Managed journey](docs/qualification/scroll-arrival/journey.json) · [Router tests](server/native-document-store.test.mjs)
- Keyboard and focus checks covered initial search focus, Escape, welcome-to-canvas focus and keyboard panel resizing. Screenshot pixel samples of welcome heading, description and primary action measured 11.9:1, 6.2:1 and 12.0:1 respectively. These samples cover those controls only. [Screenshot and contrast harness](scripts/qualify-scroll-standalone.mjs)
- The existing browser journey passed with the feature both on and off. It exercised source editing, manual save, cut/undo/redo, Tethers, Trails, grid, pinch anchoring, Reading mode, Inspector and Flint handoff. Targeted unit and router suites exercised native conflicts, composition, notes, Tethers, manifests and bounded file operations. [Feature-on browser results](docs/qualification/scroll-arrival/ui-parity.json) · [Browser workflow](scripts/qualify-scroll-ui.mjs) · [Placement tests](src/features/scrollspace/material-placement.test.ts) · [Grant tests](src/features/scrollspace/material-files.test.ts)
- Device-granted source material is read-only in this delivery. Portable Space files are writable on supporting browsers. A file-input folder is a session snapshot, and relinking on another device requires the original bytes. The managed store enforces its existing 20 MiB bound. Browser-linked files have a 128 MiB bound. Removable-volume disconnection and permission revocation are covered with adapter tests. Physical unplug/replug, OS picker UI, Safari, Firefox, Windows, Linux and assistive-technology sessions still need platform qualification.
- This run did not certify cold operating-system caches, an on-disk corrupt production index during editing, every long-document caret/toolbar intersection, or every specialist feature combination in the new presentation. The existing passage and specialist panels remain available. The editable example stays hidden pending its working-copy implementation.


## Reproducing the checks

Run the following from the repository root. Set `PLAYWRIGHT_MODULE` to an installed Playwright Core module if it is outside the repository. The managed harness creates disposable filesystem fixtures. The standalone harness takes `SCROLL_URL` from the environment.

```sh
SPACE_LIFECYCLE_PROOF=arrival node scripts/qualify-persistent-space.mjs
SPACE_LIFECYCLE_PROOF=arrival SCROLL_ARRIVAL_SUITE=journey node scripts/qualify-persistent-space.mjs
SPACE_LIFECYCLE_PROOF=arrival SCROLL_ARRIVAL_SUITE=acquisition node scripts/qualify-persistent-space.mjs
SPACE_LIFECYCLE_PROOF=ui SCROLL_UI_MODERN=1 node scripts/qualify-persistent-space.mjs
SCROLL_URL=http://127.0.0.1:4198/scroll node scripts/qualify-scroll-standalone.mjs
BENCHMARK_VAULT_SIZE=1000 BENCHMARK_SCROLL_ARRIVAL=1 node scripts/benchmark-flint-typing-browser.mjs
BENCHMARK_VAULT_SIZE=1000 BENCHMARK_SCROLL_ARRIVAL=1 BENCHMARK_SCROLL_INDEX=1 node scripts/benchmark-flint-typing-browser.mjs
```
