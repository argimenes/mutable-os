# Performance and reproduction

## Paired integrated Flint runs

Chrome 158.0.8127.108 on macOS 27.2.1 opened a new disposable Cabinet containing the same Michelangelo scholarly edition on every run. The control used the production package built from `ff88a8e5`. The candidate used the working package. Three pairs alternated control and candidate, reversing the middle pair, with twelve real insertions per run. Time to first ink starts at the driver's file-open action. A driver round trip includes automation and browser scheduling. The browser event interval begins inside the input event and ends in its queued microtask. [Comparison driver](../../chrysalis-i/qualification/authority-coherence/compare-reading.sh) · [Measured journey](../../chrysalis-i/qualification/emergence-ib/reading.mjs)

| Metric | Frozen I-B control | Corrected I-B |
| --- | ---: | ---: |
| Open to first ink, three runs (ms) | 643, 596, 558 | 558, 585, 623 |
| Median open to first ink (ms) | 596 | 585 |
| Median driver round trip, 36 insertions (ms) | 5.46 | 5.41 |
| Maximum driver round trip (ms) | 74.11 | 30.83 |
| Maximum browser event interval (ms) | 0.10 | 0.10 |
| Unrelated row mutations / file requests | 0 / 0 | 0 / 0 |

The per-run driver medians were 3.59, 3.99 and 11.86 ms on the control and 5.60, 3.37 and 8.03 ms on the candidate. The first pair had a higher candidate maximum (30.83 vs 10.01 ms). The third pair had a higher control maximum (74.11 vs 18.75 ms). On this machine the previously supplied 329 ms first-ink and 1.71 ms typing medians were both faster than the new measurements, including the rerun of that same control. The comparison supports similar candidate and control performance on this workload. Six cold sessions provide limited evidence about perceived latency and rare tails. [Control samples](evidence/reading-comparison/1-before.json) · [Candidate samples](evidence/reading-comparison/1-after.json) · [All six recordings of measurements](evidence/reading-comparison/) · [Prior qualification](../authority-coherence/qualification.md)

## Bounded work and navigation

At 16 and 8,192 sibling Blocks, adjacent Up/Down navigation still took one ordinal lookup, one candidate read and zero role scans. The Chrome journey exercised the production solver with wrapped, short and empty Blocks, selection and IME. The Frame Coordinator reduced 32 host frame requests to one and coalesced 224 of 256 submitted reactions while executing 32. With one and 100 resident Applications a physical command incurred one targeted focus request, two availability checks on the target and one handler invocation. The resource writer's edit witness recorded zero Workspace inventory reads and captures while typing. [Navigation counter test](../../chrysalis-i/test/flint-navigation-work.test.mjs) · [Production navigation](evidence/gate/sovereignty/flint-navigation.json) · [Scheduler counters](evidence/gate/scheduler-comparison.json) · [Focus counters](focus.md) · [Resource counters](resources.md)

## Separate repository Flint frame benchmark

This driver loads the existing repository Flint shell under `src`, with a 499-character, eight-paragraph fixture and twelve samples. The Chrysalis Desktop and this driver use different application entry points. The driver, editor implementation and Vite configuration were unchanged relative to the frozen control. After a 1,242.5 ms frame in the inherited gate, we reran the working tree and built the same workload from an isolated archive of the baseline source. Two further alternating runs checked whether the adverse difference recurred. [Benchmark driver](../../../scripts/benchmark-flint-typing-browser.mjs)

| Executed run, in order | Synchronous median / maximum (ms) | Frame median / maximum (ms) |
| --- | ---: | ---: |
| [Candidate in inherited gate](evidence/gate/flint.json) | 10.6 / 21.4 | 28.4 / 1,242.5 |
| [Candidate repeat](evidence/flint-repeat/results.json) | 14.2 / 36.5 | 109.2 / 883.8 |
| [Frozen control](evidence/flint-control/results.json) | 6.9 / 27.4 | 33.5 / 372.0 |
| [Candidate in final pair](evidence/flint-pair-candidate/results.json) | 11.9 / 23.7 | 30.0 / 241.2 |
| [Frozen control in final pair](evidence/flint-pair-control/results.json) | 11.3 / 44.2 | 51.6 / 864.8 |

All five runs restored the original text on Undo and counted zero snapshots, status reads and vault-row updates. The two largest candidate frame delays occurred on the first insertion in their respective runs. The synchronous maxima in those runs were 21.4 and 36.5 ms. The frozen control also showed a long frame, and the direction of the difference reversed in the final pair. These samples locate most of the delay outside the timed synchronous handler. Its cause and user-visible extent remain unresolved.

## Reproduction

Use Node 22.12, a local Chrome installation, the repository's browser test environment and the locked dependencies at the root, in `atlas-viewer` and in `metamorphosis/chrysalis-i`. The independent consumer and the production builds import the actual package entry points.

```sh
npm ci
npm ci --prefix atlas-viewer
npm ci --prefix metamorphosis/chrysalis-i
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i test
npm --prefix metamorphosis/chrysalis-i run test:mutable
```

For the paired comparison, build the Mutable package in both checkouts. Use the same locked dependencies, Chrome and scholarly specimen, with a fresh output directory. The full inherited gate requires the two pinned historical control trees described in its driver. [Milestone gate](../i5c/qualify.sh)

```sh
sh metamorphosis/chrysalis-i/qualification/authority-coherence/compare-reading.sh "$controlPackage" "$candidatePackage" "$output/reading"
sh metamorphosis/verification/i5c/qualify.sh "$PWD" "$foundation" "$correctedI5B" "$output/gate"
```

## Glossary

- [Plum](../../ontology/glossary.md#term-plum) — an observed strength preserved with a comparable workload.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — counts of work as unrelated data grows.
