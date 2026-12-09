# Qualification record

**Baseline** · clean `7580ab5596b11b68cda1f41204dbd1b8970dbb38`. **Candidate** · the HLA working-tree changes based on that revision. macOS Darwin 27.2.0, Apple M1 arm64, 8 GiB, Node 22.12.0, headless Chrome 158.0.8127.108. Use the package lockfiles for reproduction. The initial checkout lacked the Chrysalis dependencies. Its first unit/build attempt resolved missing or incompatible packages, and its first direct Cell benchmark omitted `--expose-gc`. The baseline below uses the locked install, rebuilt browser bundles and the correct GC flag.

## Behaviour and boundaries

| Check | Baseline | Candidate | Evidence |
|---|---|---|---|
| Chrysalis type check and desktop build | Pass | Pass | TypeScript including independent SDK consumer. esbuild desktop production bundle. |
| Chrysalis Node suites | 83/83 | 84/84 | Import boundaries, headless SDK, external presentations, mutation and replay oracles, owner leases, dirty saves, input, lookup cancellation and topology. |
| Added characterisation run against archived code | 1/1 | Included above | Paste 530,000 supplementary scalars between resident endpoints. Check staged visibility, lazy allocation, removed identity count, UTF-16 conversion, surviving references and reclamation. |
| Native, hybrid and I2, I3, I4 Chrome journeys | Pass | Pass | Rebuilt trial, immediate text, scoped annotation repair, focus, application restart, manual save, semantic lookup and structural authoring. |
| Independent I1 and I1-C controls | Pass | Pass | 400 differential commands against the archived I1 and 40 measurements of forward/reverse work at five distributions and cuts in the I1-D comparison. |
| Atlas catalogue, production build and browser | Pass | Pass | Two catalogue tests plus real pane, source, graph and prototype journeys. |
| Folio range and thread fixtures | Pass | Pass | Node grapheme continuation and Vitest occurrence clipping/provenance. |
| Folio I–III Chrome journeys, local/URL PDF import and desktop manual-save/reopen | Pass | Pass on final source | Separate disposable vaults. The successful III runs each bound 118 references, resolved five visible Threads and saved no transient interactions. |
| Flint ordinary typing and undo | Pass | Pass | Exact text restored in Chrome with zero observed snapshots, save-status reads, vault rows, worker starts and service requests. |

## Work and timing

The [machine-readable results](measurements.json) contain both sides of the semantic, text/anchor alternative, Cell, hybrid, native, delta, walkthrough and Flint runs. The historical version labels printed by comparators identify their representation, even when the comparator loads today's checkout for the candidate. The HLA comparison is between the top-level `before` and `after` entries.

| Workload | Baseline | Candidate |
|---|---:|---:|
| Million-scalar optional Cell directory, initial heap delta | 192,808 B | 192,808 B |
| Same workload, allocated / copied / released Cells | 7,168 / 7,668 / 0 | 7,168 / 7,668 / 0 |
| Same workload, index writes / lookup steps | 81,670 / 26,727 | 81,670 / 26,727 |
| Prefix edit, 10,000 suffix Properties, examined / boundary writes / anchor steps | 0 / 0 / 242 | 0 / 0 / 242 |
| Hot redo, explicit changes / boundary writes / interval steps | 6,250 / 12,500 / 40,434 | 6,250 / 12,500 / 40,434 |
| Hybrid surface, 10,000 marks, 6 edits, text patches / range writes / caption writes | 6 / 0 / 120 | 6 / 0 / 120 |
| Native journey, deliveries / full text reads / full mark reads | 240 / 0 / 0 | 240 / 0 / 0 |

All 16 Cell comparison rows had identical work counters. All non-timing fields of the 40 delta comparison rows matched, as did the five mutation walkthrough records. Headless heap deltas can include collection of earlier allocations and sometimes go negative. The actual allocation and index counters are stronger evidence of bounded work than retained-heap differences between individual runs.

For timings, five additional fresh Node processes per revision alternated baseline-first and candidate-first. Each process ran the original benchmark, with 20 warm-up and 100 timed insert/delete/query cycles for each of 12 fixtures. The following are medians of run medians, in milliseconds. Browser activity also occurred on the machine.

| Scalars / marks | Insert before / after | Delete before / after | Query before / after |
|---|---:|---:|---:|
| 1,000 / 0 | 0.0160 / 0.0193 | 0.0183 / 0.0221 | 0.0028 / 0.0031 |
| 10,000 / 0 | 0.0135 / 0.0133 | 0.0152 / 0.0148 | 0.0028 / 0.0028 |
| 100,000 / 512 | 0.0315 / 0.0231 | 0.0343 / 0.0250 | 0.0037 / 0.0027 |
| 1,000,000 / 0 | 0.0148 / 0.0171 | 0.0160 / 0.0184 | 0.0029 / 0.0034 |
| 1,000,000 / 512 | 0.0238 / 0.0216 | 0.0271 / 0.0240 | 0.0040 / 0.0035 |

For the smallest unannotated insertion, run medians ranged from 0.0137 to 0.0202 ms before and 0.0121 to 0.0208 ms after. For a million unannotated scalars they ranged from 0.0129 to 0.0231 ms before and 0.0148 to 0.0232 ms after. These observations support stable work at the tested scales. They do not establish latency equivalence at microsecond resolution.

The separate real Flint control used 12 native keyboard samples on the same eight-paragraph fixture. Synchronous median was 11.5 / 10.4 ms and frame median 36.2 / 26.7 ms before / after. Frame p95 was 510.1 / 1,147.2 ms. With 12 samples, this percentile selects the maximum. The outliers deserve separate attribution before making a user-visible latency claim. These runs do not establish a performance improvement.

Four additional real Flint runs were serialised in baseline, candidate, candidate, baseline order to examine the frame tail. All restored the fixture and reported zero work for the five counters above. The same outlier magnitude did not recur consistently. These controls cannot attribute headless frame stalls to an editor change.

| Serial repeat | Synchronous median (ms) | Frame median (ms) | Frame p95 (ms) |
|---|---:|---:|---:|
| Before 1 | 9.7 | 32.6 | 610.3 |
| Before 2 | 8.0 | 20.6 | 168.2 |
| After 1 | 6.2 | 16.6 | 420.1 |
| After 2 | 6.3 | 13.5 | 428.5 |

## Folio browser evidence

The final Folio I and II journeys verified spatial reading and separate spread persistence. The III journey verified selection, multi-binding, Thread endpoints at zoom and after a leaf swap, Flint edits, manual save and relocation. With the spatial view present, both revisions counted one read Block and zero snapshots, projection builds or summary rebuilds during the measured edits. PDF Actions exercised both file and URL input. The desktop journey reopened a saved publication, checked dirty-close handling and exercised vault switch and fallback.

A candidate III attempt timed out at the Save click. Another exited after reporting a missing browser global without producing fresh evidence. The serial repeat used the same assertions and timeouts, with extra navigation and error logging in the disposable verifier. It completed the relocation, emitted the final stats and wrote a new evidence file. The harness also logged an HTTP 500 on the vault-establish endpoint during the successful repeat. That response was not isolated to a cause. The separate PDF and desktop tests passed. Reruns qualify the exercised paths without explaining every earlier intermittent failure.

The three Folio Flint typing drivers completed on both revisions, including serial retries when compact fixture startup exceeded the original browser deadline. Per revision, edition I ran four with/without-source-range comparisons, edition II ran four I/II comparisons, and edition III ran two II/III comparisons. All twenty trials restored their text and reported zero snapshots, service requests and worker starts. Each trial used twelve native keyboard samples. The measurement file includes their individual results.

Historical corpus extraction, external manuscript comparison and human visual or assistive-technology evaluation were outside these reruns. The PDF Actions journey did exercise fresh import. The thresholds and expected assertions in the retained oracles were preserved. The independent failures in the [deferred register](deferred.md) limit the scope of the passing results.

## Reproduction

From `metamorphosis/chrysalis-i`, use the locked dependencies and rebuild before browser tests. The following are the main entry points.

```sh
npm ci
npm run check
npm test
npm run build:i2
npm run test:browser
node test/i2-browser.mjs
node test/i2-browser.mjs --topology
node test/i2-browser.mjs --interactions
npm run bench
node --experimental-strip-types qualification/i1c/browser.mjs
node --expose-gc --experimental-strip-types qualification/i1c/cell-compare.mjs
node --expose-gc --experimental-strip-types qualification/i1c/compare.mjs
node --expose-gc --experimental-strip-types qualification/i1c/pair.mjs
node --expose-gc --experimental-strip-types qualification/i1d/compare.mjs
node --experimental-strip-types qualification/i1c/walkthroughs.mjs
```

Use `npm test` and `npm run test:browser` from `atlas-viewer`. From the repository root, use `node --test experiments/folio/iii/ranges.test.mjs` and `node_modules/.bin/vitest run src/features/folio/threads.test.ts`. For the Flint control, set `BENCHMARK_TYPING_SAMPLES=12`, `BENCHMARK_SKIP_CPU_PROFILE=1`, `BENCHMARK_SKIP_SCREENSHOT=1` and a disposable `BENCHMARK_OUTPUT` before running `node scripts/benchmark-flint-typing-browser.mjs`.

Run Folio's browser and typing drivers in a disposable copy with the same sources, dependencies, corpus and generated inputs. The historical drivers write into their edition's evidence directory. Keep source files under the Vite root. Symlinking the source tree caused a worker allow-list refusal in an initial baseline run and symlinking the root HTML broke Vite's HTML proxy. Both were corrected in the fixture.

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Folio](../../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Flint](../../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Directory](../../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
