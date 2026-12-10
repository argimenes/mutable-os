# Qualification and performance evidence

The frozen control is `0834fead`. The inherited milestone gate passed 299 runtime tests, 59 architecture-suite tests and all ten existing Desktop browser journeys. Its outputs include feature-off runs, the geometry oracle, coordinated scheduling, storage and migration, headless and empty Desktop cases, independent Applications and instrument substitution. A final rerun after the additional controls passed all 303 runtime tests, strict TypeScript, the production build and both authority and navigation browser journeys. The focused suites overlap with the runtime population. [Milestone output](evidence/gate/runtime.tap) · [Architectural output](evidence/gate/sovereignty/architecture.tap) · [Desktop journeys](evidence/gate/sovereignty/independent-desktop-result.json) · [Final rerun](evidence/final-runtime.tap)

## Integrated reading workload

Chrome 158 opened a disposable Cabinet containing the same scholarly specimen, mounted the first Flint ink, exercised contextual instruments and inserted twelve characters. The initial control run preceded the refactor. Six repeat runs alternated control and candidate, reversing the middle pair. Each used a fresh browser, Cabinet and recording. The measured opening interval begins immediately before the driver clicks the file and ends at the first attached active ink path. Typing round trip includes driver and browser scheduling.

| Measurement | Control | Candidate |
| --- | ---: | ---: |
| Open to first ink, original qualification | 656 ms | 389 ms |
| Open to first ink, three repeats | 747, 426, 454 ms | 472, 326, 329 ms |
| Median opening time across repeats | 454 ms | 329 ms |
| Median driver round trip across 36 insertions | 1.12 ms | 1.71 ms |
| Maximum driver round trip across 36 insertions | 5.82 ms | 7.23 ms |
| Unrelated row mutations / file requests during typing | 0 / 0 | 0 / 0 |

The repeated candidate round trip was 0.59 ms higher at the median. The browser-side event intervals were at or near timer resolution. These samples establish bounded work and quantify the driver-observed difference. They cannot attribute it to a particular handler or establish perceived input latency. [Initial control](evidence/before/reading.json) · [Candidate gate](evidence/gate/sovereignty/reading.json) · [All paired measurements](evidence/reading-comparison/) · [Comparison driver](../../chrysalis-i/qualification/authority-coherence/compare-reading.sh)

## Existing Flint typing benchmark

The separate repository Flint benchmark uses a real Chrome session and a native Document on its existing shell. The authority consolidation changes Chrysalis code. The pre-existing benchmark and its original application source under `src` are unchanged in this candidate. The integrated comparison above directly exercises the changed application.

| Twelve samples per run | Before refactoring | Candidate gate | Candidate repeat |
| --- | ---: | ---: | ---: |
| Synchronous median | 9.0 ms | 6.5 ms | 9.4 ms |
| Synchronous maximum | 53.9 ms | 11.5 ms | 14.0 ms |
| Frame median | 30.3 ms | 16.6 ms | 22.0 ms |
| Frame maximum | 322.9 ms | 449.8 ms | 640.3 ms |
| Snapshots / status reads / vault-row updates | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

The largest candidate frame was the first sample in both runs. Synchronous work in those same samples took 11.5 ms and 12.9 ms. The control's largest frame was sample seven. All runs verified literal Undo and retained zero unrelated-work counters. The measurements localise the longer tail outside the measured synchronous handler. They leave the cause of the frame delay unresolved. [Original samples](evidence/before/flint/results.json) · [Candidate samples](evidence/gate/flint.json) · [Repeat samples](evidence/flint-repeat/results.json)

## Reproduction

From the repository root, install the locked Chrysalis and Atlas dependencies and use the repository's local Chrome test environment. For the historical I5-C comparison, supply the pinned foundation and consolidated I5-B roots described in its driver. The reading comparison takes the built Chrysalis package directories for the control and candidate.

```sh
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i test
npm --prefix metamorphosis/chrysalis-i run test:mutable
sh metamorphosis/chrysalis-i/qualification/authority-coherence/compare-reading.sh "$baselinePackage" "$candidatePackage" "$output"
sh metamorphosis/verification/i5c/qualify.sh "$PWD" "$foundation" "$previous" "$output/gate"
```

The independent review distinguishes observed baseline failures from SDK operations first introduced in this candidate. The source-contract audit checks declaration documentation and glossary references. The interactive demo uses disposable copies of the scholarly editions and can be started with `npm --prefix metamorphosis/chrysalis-i run demo:mutable`. [Independent assessment](independent-review.md) · [Source audit](evidence/source-contracts.json)

## Glossary

- [Plum](../../ontology/glossary.md#term-plum) — a successful observed behaviour retained as a comparison workload.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — measured work as unrelated inputs increase.
