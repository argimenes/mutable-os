# Regression and performance qualification

The control was the clean Git revision `ea93f22c059c16ff420eca4248453bf1d3d40392`. An APFS copy retained its code, locked dependencies, application assets and Git objects for the historical comparison drivers. The candidate was the working tree identified by the [file ledger](ledger.md). Runs used Node 22.12.0 on an Apple M1 with 8 GiB memory, Darwin arm64, and headless Chrome 158.0.8127.108. Workload outputs, failed Flint start dispositions and paired timing samples are preserved in [measurements.json](measurements.json).

## Results

| Check | Control and candidate observations |
|---|---|
| Production and SDK builds | The repository client/server build, Chrysalis strict type check, Atlas bundle and desktop build passed in both trees. Vite warned about large chunks and mixed dynamic/static imports. Bidirectional TypeScript assignment against the control passed for 62 exported type declarations and five public entry modules. The package consumer compile fixtures ran with the regular type check. |
| Chrysalis Node suite | **86/86 control and 88/88 candidate.** The two added public-API tests cover refusal before reading a destination-index getter, and stable references/editors across mixed simple move, compound assembly, text edit, undo and redo. Existing checks cover Unicode, endpoint affinity, independent range oracles, manual save, wire reconstruction, grants, scoped dispatch, subscription failure, retirement and replay. |
| Targeted coordinate and Cell checks | A scalar-array oracle exercised 288 replacements over five representative strings. Both versions made 16,634 supplementary-position comparisons and 1,510 pair writes. The eight-size, 32-edit Cell probe checked preserved object identity, zero materialisation during reconciliation and at most 256 scalars per backing read. A three-scalar replacement transferred two references, dropped one, rewrote one page end and made zero page-search comparisons. Reading the new scalar raised the cumulative allocation from three to four. |
| Historical representation and edit workloads | Eight comparisons matched on their deterministic observations. They cover 16 Cell model rows, 12 text sequence rows, 44 anchor rows, five explicit edit walkthroughs, 40 I1-D projection rows, the paired historical driver with 400 differential commands, semantic work counts and real browser work. Some drivers compare two pinned historical engines. The native, semantic and I1-D candidate paths also exercise the current implementation. The raw results retain each driver's version labels. |
| Chrysalis browser and lifecycle | The native editor and the I2, I3 and I4 desktop journeys passed on both versions, including real composition, peer selection/history, restart after manual save, navigation, menus, collective annotations and teardown. The separate hybrid fixture checked 48 endpoint pairs across two occurrences. In native burst rows, one/two clients received 100/200 deliveries respectively, with zero whole-text and whole-mark reads at either size. Counts and eligibility, including the hybrid fixture's zero-event fields, matched. |
| Bounded editing work | The application test performs 30 edits with 128 unrelated Blocks. Unrelated callbacks, storage writes and whole-text/whole-mark reads stay at zero. The Folio III real editing journey read one affected Block, with zero snapshots, projection builds or summary rebuilds. A new test instruments placement lookup with 1,024 unrelated frames. [Application review](application-review.md) · [Outer review](outer-review.md) |
| Folio and Atlas | Both revisions passed the three edition journeys, PDF actions, desktop integration, source reconstruction/imports, Atlas tests and browser navigation, gallery checks, launcher and client/server type checks. Seventeen regenerated native documents matched byte-for-byte. All nine capture images retained their original text, links and dimensions. Five sample pages matched. Edition I's candidate network-silence check initially observed a startup request in its measurement window, then passed unchanged on retry. Each revision also completed ten edition-specific Flint trials of 12 inputs each with restored text and zero snapshots, service requests or worker starts. Control editions II and III needed serial retries after mount timeouts. Candidate edition I passed on a serial retry after a Vite shutdown failure. [Outer suite details](outer-review.md) |
| Mounted geometry | With zero decorations the fixture observed zero slice/DOM-range reads in both versions. For one decoration the readings were 3/1 before and 1/1 after. For 128 coincident decorations they were 384/128 before and 1/1 after. Alternating between two intervals gave 384/128 before and 1/2 after. The browser checked the individual paths' identity, fill, order and geometry. [Fixture](../../../experiments/folio/iii/geometry-work.fixture.mjs) |

The deterministic comparison includes operation counts, digests, references, projections and result fields appropriate to each driver. In the hybrid fixture `totals` measures elapsed DOM-call time and `count` measures calls. Both are preserved in the raw data. Timings and retained-heap samples legitimately differ between executions.

The final source-contract check read 325 files including the nine current audit narratives. It checked 1,754 local references to 358 glossary identifiers, 640 documented type/class members, 13 constructor fields and 43 wire fields. A separate pass through the actual Atlas catalogue resolved all 339 ledger assessment links and matched all 316 candidate digests. [Independent reconciliation](core-review.md#independent-reconciliation-of-the-submission)

## Timing and allocation

At one million scalars and 512 Properties, standalone median insert/delete times were 0.0425/0.0436 ms on the control and 0.0201/0.0242 ms on the candidate. A second comparison kept both versions in one Node process. Five owner pairs each warmed up for 500 insert/delete/query cycles per version, then ran eight alternating batches of 250 cycles. Median batch time per combined cycle was 0.0489 ms before and 0.0440 ms after. All final owner work counters and diagnostics agreed for each pair. The heap sample for the standalone dense row was 5,474,400 bytes before and 3,085,560 after. Those snapshots depend on garbage collection. The exact Cell allocation counters and surviving object checks give a more useful regression bound.

The real Flint driver entered and undid 12 characters per successful run. The two completed control runs had median synchronous dispatch times of 5.0 and 16.9 ms. The working-tree and final candidate runs measured 6.4 and 17.0 ms respectively. All four returned to the original text, with zero snapshots, file-status reads, service requests and worker starts. Frame medians varied from 16.8 to 224.2 ms across these runs. Another control start and two final-candidate starts timed out waiting for the compact editor to mount, before collecting samples. Builds, indexing and browser runs overlapped on this host. These measurements support the recorded work bounds. They cannot establish an improvement in user-visible typing latency.

## Reproduction

Use the same Node, installed desktop browser, locked dependencies and complete assets on both checkouts. Use disposable copies for importers and browser drivers that write fixtures. Run the following from the Chrysalis package after the root client/server build.

```sh
npm run check
npm test
npm run build:i2
npm run build
node test/browser.mjs
node test/i2-browser.mjs
node test/i2-browser.mjs --topology
node test/i2-browser.mjs --interactions
node --expose-gc --experimental-strip-types test/benchmark.mjs
for fixture in qualification/i1c/{cell-compare,compare,pair,walkthroughs,browser}.mjs qualification/i1d/compare.mjs
do
  node --expose-gc --experimental-strip-types "$fixture"
done
```

From the repository root, run `scripts/benchmark-flint-typing-browser.mjs` with Node, `BENCHMARK_TYPING_SAMPLES=12`, `BENCHMARK_SKIP_CPU_PROFILE=1`, `BENCHMARK_SKIP_SCREENSHOT=1`, and a separate `BENCHMARK_OUTPUT` directory for each run. The current mounted Folio fixture runs through `experiments/folio/iii/verify.mjs`. For source contracts, the HLA II checker accepts additional repository-relative paths after its default inventory. The ledger identifies the four new implementation/fixture files. [Historical checker](../human-legibility-ii/check-source-contracts.mjs)

## Glossary

- [Correctness oracle](../../ontology/glossary.md#term-oracle) — an independently computed expectation for a result or invariant.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — a workload that counts which work grows with related or unrelated data.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — a single mounted view whose delivery and geometry costs can be measured separately.
