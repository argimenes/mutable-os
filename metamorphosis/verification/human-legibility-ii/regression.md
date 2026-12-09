# Regression qualification

The original audit below records its findings at revision `1346117`. The subsequent member, naming and call-site review has its own source evidence and measurements. [Supplementary audit](supplement.md)

The control was commit `edde6314fb0ef4d44145ea8949408f2150805fd9`. Initial runs used its clean checkout. Subsequent control runs used copies extracted from that commit. Candidate measurements use the reformed source. The host was an Apple M1 with 8 GiB RAM and Node 22.12.0. Timings below are milliseconds. Machine-readable results include all size and density combinations, repeated trials, deterministic counters and import comparisons. [Measurements](measurements.json)

| Check | Observed result |
|---|---|
| Chrysalis type checking, SDK and unit suite | Passed on both versions, 84 tests each. The control initially lacked package dependencies. Installing the locked dependencies and rerunning on unchanged source passed the type check, tests and desktop build. |
| Headless and desktop browser journeys | Native editing and I2 desktop, I3 topology and I4 interactions passed. Hybrid browser checks included 48 endpoint pairs in two occurrences. A control run initially lacked the Atlas dependencies and built prototype. It passed after preparing the archived sources and rebuilding the viewer. |
| Reference coordinate probe | 288 replacements covered every ordered gap pair in five strings with four inserts. Before and after installation the probe checked both directions, surrogate interiors and invalid numeric inputs. Each version charged 16,634 coordinate search steps and 1,510 pair writes. |
| Independent representations | All 16 Cell rows matched. All 12 sequence rows matched on counters, digest and fragmentation. All 44 anchor cases matched on the recorded counts and results. Comparison also covered 400 differential commands, I1-D projections, five walkthroughs, semantic edit visits and native browser work. |
| Large replacement and identity | The 530,000-scalar paste test exercised the non-variadic directory replacement, retained the two surviving Cell references, kept insertion slots cold and checked removal. Type checking, tests and comparison harnesses ran again after the operation renames. |
| Folio and Atlas | Twenty-one checks passed in each prepared checkout. They include all three edition journeys, PDF actions, native desktop integration, importers, Atlas catalogue and real Chrome, launcher, browser-based samples and client/server type checks. Seventeen generated native documents were byte-identical. The III typing exercise had one Block read and zero snapshots, projection builds or summary rebuilds. |
| Repository production build | The top-level client and server build passed from the final checkout. Vite reported chunk-size and mixed static/dynamic import warnings. |
| Edition-specific Flint typing | All three edition wrappers completed on both versions. Each side ran ten cases, restored its fixture and reported zero snapshots, service requests and worker starts. The baseline II wrapper needed a retry. The candidate I wrapper twice timed out mounting its Flint fixture in a partial scratch tree. A private-cache run exited during Vite shutdown. It passed in the prepared complete checkout. |
| Gallery | Chrome loaded nine original images in each checkout. Headings, captions, alternative text, destinations and 1440 × 940 intrinsic dimensions matched. |

## Measured cost

Five paired runs alternated control and candidate order. In the million-scalar, 512-Property row, median insert/delete time across runs was 0.0205/0.0205 on control and 0.0491/0.0509 on candidate. At the same size with zero Properties it was 0.0104/0.0113 and 0.0112/0.0121. The observed dense slowdown warranted a further test.

The follow-up loaded both implementations into one process. Five fresh owner pairs each received 500 warm-up insert/delete/query cycles, then eight alternating batches of 250 cycles. Every diagnostic and work counter agreed at the end of every pair. Median batch time per combined cycle was 0.0378 ms for control and 0.0376 ms for candidate. The direction varied between pairs. The standalone slowdown is recorded in full. These measurements leave small timing differences unresolved.

Real Flint typing and undo passed, with zero full snapshots, service requests, worker starts or vault-row reads, and restored text. Under concurrent load the initial control and candidate had sync medians of 4.4 and 10.3 ms. Two reordered repeats per version gave control medians of 6.5 and 8.3 ms and candidate medians of 5.1 and 6.5 ms. The final smoke run had an 8.0 ms sync median. Frame timing varied substantially across runs. These headless results establish the recorded work bounds and do not establish an interactive latency improvement.

## Environment and reproduction

The scratch Folio host initially lacked built native-store and relocation helpers. Both versions completed the asserted journeys after building the helpers. A prepared control run also missed its Flint discovery assertion before succeeding on retry. The first Atlas source preview correctly refused a symlink to an external archive. Repeating with a physical copy passed. The edition I importer expects its study directory as the working directory, and the sample-capture runner needs the study’s Playwright dependency. These recovery details and the successful results are recorded with the measurements.

From the Chrysalis package, run `npm ci`, `npm run check`, `npm test`, `npm run build:i2`, the three `test/i2-browser.mjs` variants (default, `--topology`, `--interactions`) and `npm run test:browser`. The representation workloads live in qualification/i1c and qualification/i1d. The semantic timing driver is test/benchmark.mjs and uses Node’s exposed garbage collector. Run the Atlas tests and browser build from atlas-viewer. Run Folio import and verification drivers in a disposable checkout because they produce fixtures and evidence. For real Flint, run the repository’s benchmark-flint-typing-browser.mjs with an explicit BENCHMARK_OUTPUT location and the same sample count for both versions.

## Glossary

- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — A check that measures the work caused by an operation as unrelated data grows.
- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Repository revision](../../ontology/glossary.md#term-source-revision) — The Git commit defining the source tree under examination.
