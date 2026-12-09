# I1 trial measurements

**AS-IS · 8 December 2026.** Apple M1, 8 GiB, macOS 27.2.1 arm64, Node 22.12.0, headless Google Chrome 158.0.8127.108. These are local observations on a shared development machine. All times below are milliseconds. Reproduce the measurements with the [run instructions](README.md). The original fixture, sample counts and counter assertions are in the [semantic harness](test/benchmark.mjs) and [browser workload](test/browser-workload.mjs).

## Semantic work

Each headless fixture contains one text-bearing Block. Every fifth scalar is supplementary. Construct five fresh runtimes, then use a fresh owner for 20 warm-up and 100 measured midpoint insert/delete/intersection cycles. Create all ranges before timing the edits. The 20-scalar ranges are evenly spaced, so the 1,000-scalar dense fixture has substantial overlap. Count every segment visit. The check after each series compares the exact final text with its starting value. The full results include construction distributions, total annotation construction time, queries, peak samples and GC-assisted heap deltas. [Twelve headless fixtures](qualification/semantic.json)

| Scalars | Ranges | Construction median | Insert median | Insert p95 | Delete p95 |
|---:|---:|---:|---:|---:|---:|
| 1,000 | 0 | 1.812 | 0.021 | 0.075 | 0.073 |
| 1,000 | 512 | 0.095 | 0.183 | 0.497 | 0.411 |
| 10,000 | 512 | 0.294 | 0.137 | 0.289 | 0.255 |
| 100,000 | 512 | 1.313 | 0.199 | 0.403 | 0.413 |
| 1,000,000 | 0 | 15.302 | 1.634 | 2.808 | 2.655 |
| 1,000,000 | 512 | 10.776 | 1.632 | 3.297 | 3.603 |

The plan visited exactly the target Block's R segments on each edit, independent of how many changed. Creating 512 annotations in the 1,000-scalar fixture took 2.50 ms in total. An explicit full Cell materialisation at one million scalars added approximately 48.4 MB of heap; inserting one scalar with that subscriber attached took 6.94 ms in a single sample. The headless and native HTML paths omit this allocation. Heap figures compare forced-GC readings after fixture strings already exist. String sharing, GC and warm-up make these estimates unsuitable as per-character budgets. The recorded construction times precede range creation. The differences between rows with the same text size illustrate run-order noise.

The supplementary-character index is cheap to query, but an insertion in the middle of the million-scalar fixture shifts approximately 100,000 subsequent supplementary entries. This and the JavaScript string representation are candidates for a chunked comparison. The separate locality test holds the active edit and subscriber fixed while growing unrelated annotated Blocks and listeners from one to 1,000. Both runs recorded one local segment visit, one changed record, one transaction, one delivery and zero Block lookups or full text/range reads during that edit. [Bounded-work regression](test/core.test.mjs)

## Browser work

The actual Atlas bundle receives browser input through the native textbox. The conformance case uses Chromium's keyboard, composition and Undo paths. The timed projection cases use a midpoint SDK splice to isolate synchronous semantic and DOM delivery. The first mounted sample constructed its fixture and HTML tree in 0.7 ms. This single sample excludes navigation, bundle loading and physical paint. For each size/client pair the timed loop performs ten warm-up and forty sampled insertions, each reversed by a deletion. A separate twelve-cycle run waits for animation frames between edits. [Browser evidence](qualification/browser.json)

| Scalars | Ranges | Views | Sync insert median | Sync insert p95 | Insert to next frame callback, median |
|---:|---:|---:|---:|---:|---:|
| 1,000 | 8 | 1 | 0.1 | 0.2 | 16.6 |
| 1,000 | 8 | 2 | 0.1 | 0.2 | 16.7 |
| 10,000 | 64 | 1 | 1.0 | 1.2 | 16.6 |
| 10,000 | 64 | 2 | 2.0 | 3.7 | 16.7 |

The first implementation updated each inspector label and explicitly assigned both native Range endpoints during every edit. On the 10,000-scalar fixture its sync insertion p95 reached 13.9 ms for one view and 15.2 ms for two. The final implementation patches text and caret synchronously, lets native ranges follow ordinary disjoint splices, and coalesces checks for affected handles and captions before paint. Forty burst samples reached 1.2 ms and 3.7 ms p95 respectively. The samples come from separate runs. They establish a reason to retain the cadence separation while leaving hardware-independent speed claims open. Frame-callback timing includes scheduling and cannot certify display latency. [Earlier synchronous projection](qualification/browser-before-cadence.json) · [Final projection](qualification/browser.json)

The two-view, 64-range burst made 6,400 segment visits and 200 deliveries for 100 commands. After draining frame work, full text and annotation enumeration counts remained zero. Both clients retained their text nodes. Unmount removed their subscriptions, pending frame work and shared highlight groups. I1 retains every displayed fixture annotation and inspector row. Million-character HTML rendering, sparse viewports, native screen-reader use and GPU/display latency await their assigned qualifications.

## Existing Flint control

From the repository root, run the following command twice with separate output directories. The existing harness opens an in-memory copy of the Michelangelo letter, exercises its real Flint entry point, types and undoes a real Chrome character. The active paragraph has 499 characters, across a Document with eight rendered paragraphs.

```sh
BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_TYPING_SAMPLES=12 BENCHMARK_OUTPUT=/tmp/chrysalis-i1-flint-control node scripts/benchmark-flint-typing-browser.mjs
```

| Run | Sync median / p95 | Frame median / p95 | Snapshots / status reads | Text restored |
|---|---:|---:|---:|---|
| Before trial construction | 9.7 / 39.4 | 22.8 / 368.3 | 0 / 0 | Yes |
| During final qualification | 15.4 / 57.6 | 394.3 / 1410.6 | 0 / 0 | Yes |

The Flint bundle has no dependency on the trial. Host load varied during construction, the sample size was small, and the large frame-time differences have no established cause. These runs verify the reference editing path and show why the measured timings cannot support a comparative speed or regression claim about Flint. [Raw control samples](qualification/flint.json)

## Glossary

- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Position / Range](../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Bounded-work check](../ontology/glossary.md#term-bounded-work) — A check that measures the work caused by an operation as unrelated data grows.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
