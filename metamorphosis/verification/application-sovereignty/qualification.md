# Qualification and reproduction

**10 December 2026.** The candidate extends rejected I-B revision `f02886b30aef49a6cf2ff0f189e9342332bbb846`. Qualification ran on Darwin 27.2 arm64 with Node 22.12.0, TypeScript 5.9.3 and Chrome 158.0.8127.108. The live browser witnesses used disposable local Cabinets. The static gate runs in the package’s ordinary Node test suite. The full milestone script also builds the production bundle and drives independent installations in Chrome. [Independent review](independent-review.md) · [Permanent gate](../../chrysalis-i/qualification/sovereignty/qualify.sh)

## Performance and preserved behaviour

| Real Flint browser benchmark, 12 samples | Archived I-B | Corrected candidate |
| --- | ---: | ---: |
| Synchronous typing median, ms | 12.6 | 7.6 |
| Synchronous typing p95, ms | 21.2 | 14.6 |
| Frame median, ms | 53.9 | 22.9 |
| Frame maximum, ms | 681.5 | 396.3 |


Both captures recorded zero full snapshots, status reads and vault-row updates. The benchmark drives the existing production Flint workflow. The separate bundled Desktop journey exercises the recovered edition on real scholarly media and records file requests and unrelated row mutations during typing. Timings on this machine vary with browser scheduling and system load. Operation counts provide the regression assertions. [Original Flint control](../emergence-ib/evidence/gate/flint.json) · [Candidate samples](evidence/gate/flint.json) · [Recovered Desktop measurements](evidence/gate/sovereignty/reading.json)

The inherited comparison matched all 40 I1-D workload rows. The geometry and Frame Coordinator gates ran under the existing feature configurations. A separate bounded-input check used 1 and 128 unrelated participants declaring the same gesture. Neither population received an availability check or state capture during foreground dispatch. Structural coverage includes transitive imports, public entry points, dynamic imports and negative control programs. [Comparison](evidence/gate/comparison.json) · [Geometry oracle](evidence/gate/geometry-oracle.json) · [Scheduler comparison](evidence/gate/scheduler-comparison.json) · [SDK workload](../../chrysalis-i/test/sovereignty-host.test.mjs)

The media census rechecked the bytes of 5,141 inventoried paths. The results were 1,416 editable and 3,725 protected. The Michelangelo and Landucci regressions covered 12 and 199 ordered children respectively. The knowledge fixture was compared against the source graph export for 116 entities, 28 relationships, 20 claims and 24 qualifiers. Concurrent same-process and cross-process file writers each produced one acknowledged write and one conflict. [Census](evidence/admission-summary.json) · [Media regressions](evidence/media-regression.log) · [Knowledge provenance](evidence/knowledge-fixture.log) · [Storage results](evidence/gate/sovereignty/storage.json)

## Reproduction

Run from the repository root with its locked dependencies, the Atlas dependencies, Chrysalis dependencies, local Chrome and the Playwright video encoder installed. Use a fresh evidence directory for each run. The inherited comparators also need the full Git history, benchmark fixtures and the two prepared controls. The foundation is `c64c472f60e104fa613360e9fe9a8880f328c4b5`. The corrected I5-B control is `0e8254c9` with its frozen source patch applied. [Control preparation](../final-chrysalis/qualification.md)

```sh
package=metamorphosis/chrysalis-i
evidence=$(mktemp -d)
npm --prefix "$package" run test:mutable -- "$evidence/desktop"
sh metamorphosis/verification/i5c/qualify.sh "$PWD" "$foundation" "$corrected" "$evidence/full"
node --experimental-strip-types "$package/qualification/emergence-ia/probe-corpus.mjs" "$evidence"
node --experimental-strip-types "$package/qualification/emergence-ia/qualify-media.mjs" "$evidence/media-regression"
python3 "$package/qualification/emergence-ib/verify-fixture.py" ../codex-data/graph
```

The source archive includes the corrected Metamorphosis tree, application fixtures, report, review and raw evidence. Its SHA-256 manifest covers each included source and evidence file. External corpus and graph exports and installed dependencies are required for their respective full-data checks.

## Glossary

- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — regression that charges work to the affected operation as unrelated data grows.
- [Witness](../../ontology/glossary.md#term-witness) — executable observation of a required property.
