# Facta II Economy II — experimental review

**Independent review and Human Architect disposition requested.** The new format substantially reduces the marked-corpus footprint and preserves the observed graph, file and resident behaviours. The [finite return](qualification-results.json) is **UNKNOWN** overall. Two inherited index decisions require review. No conflicting decision in the tested input, authorial acceptance, transition, promotion or retirement is recorded.

## Storage and remaining question

Stable bytes fell from 293,998,592 to 134,168,576 at 25,000 marks (54.4%) and from 1,174,188,032 to 536,363,008 at 100,000 (54.3%). The complete export hashes agreed at both sizes and for the separate four-segment control. Warm page-zero medians were 0.477 and 0.524 ms. The last OFFSET page at 100k took 35.40 seconds under load, similar to the prior 34.95 seconds. Do not infer that deep navigation is cheap.

Of the 50,201 value entries in the 25k control, 50,150 represented wireIndex. Eliminating incidental array indices alone reduced stable storage to 222,179,328 bytes. The next substantial contributions were narrower owner and classification trees and reuse of physical subject, header and target keys. The 25k candidate still consumed about 3.7 times the historical legacy comparison. It also had a slower measured creation median. [Raw costs and limits](benchmark.md) include the nine native cases and 140 Saves, sidecars, payload, receipt growth, role comparisons, last page cost and interference from overlapping runs.

Review whether to require a reverse Blob reference capability and whether the metadata singleton needs an independent Cabinet-ID uniqueness tree. Both remain present and held. Review the graph-only representation boundary and qualified plan tradeoffs before extending this experiment. No adoption follows from a positive result for an individual row.

## Review coordinates

| Object | Exact revision |
|---|---|
| [Starting return](../facta-ii-native-admission-i/review.md) | 8ab3cb361ab51d4248b55565ac625c1131d2d430 |
| [Authority](commission.smp) | f8c80db75023ed19e78c74ec2886a13b407acc20 |
| [Source audit](source-audit.md), [ordering](ordering-inventory.md), [indexes](index-inventory.md), [Algorithmica](design.md) | 4460159c12e6feb6c517f3c19866af3b15862df7 |
| [Design cases and prior replay](design-results.json) | 75ab082032fc6f549ef99bd26e581d4b031bcb49 |
| [Inherited counterexample](evidence/before.tap) | 242cf96552594704aa31ffc6ac4979ded557902b |
| Order-only executable, 50 owners | e514e5c7bc55bf4d7450a49289f618c3a2aae8b8 |
| Combined executable | 2cb9b4854937b4c857a743bdf5d141d71e090047 |
| [Evidence catalogue](proofs.json) and [actual reconciliation](reconciliation.md) | 6f8fc29dc51cdae1c1fe4c5dd4b6be517c980a7d |

The final [return](return.smp) pins the review revision. The publication is the Git commit adding that return on spike/facta-ii-economy-ii. Resolve with the command below and compare with the separately delivered exact publication ID. An immutable commit cannot include its own object ID.

## Qualification boundary

* [23 graph cases](evidence/qualification.tap) retain the 21 earlier cases and add two ordering checks. The injected rank now fails as an unsupported field. The optional historical same-database provider comparison is inapplicable across formats. [Fresh paired stores](evidence/cross.json) and matched exported byte streams replace that comparison. Two [original file controls](evidence/file-provider.tap) and [three physical probes](evidence/probes.tap) passed. [Typecheck](evidence/typecheck.log) and [build digest](evidence/build.log) are recorded.
* The actual [mounted journey](evidence/mounted.json) exercised stock CARDex Overview, Trait and Relation presence, Claim and return, Mentions, Documents, local edit, manual Save, inquiry and recorded inquiry. See the [mounted observation](evidence/mounted.png). This is a preservation check. No presentation redesign or CARDex approval. Browser qualification used its own disposable store.
* [Design and rule provenance](reconciliation.md) explains the relationship to the prior 26 locality and 28 reuse cases, prior four qualification challenges and 40 FE2 examples. The frozen [input](input.json) and the [results](qualification-results.json) distinguish justified actions from two IJ4 holds. Any further missing proof blocks that additional decision. The offline pilot issues no authority.
* The mixed fanout controls are smaller than the homogeneous size series. Raw native captures and benchmark counters are observations from this implementation. Independent seed and cross-format tests cover the named examples. No exhaustive enumeration, all-workload fidelity or arbitrary provider guarantee is implied. A saved reference page is bounded in headers. Matching-set and offset work, owner-wide cold acquisition, required rebuilds and large immutable requests remain real costs. Unmeasured workload mixes and future interoperability remain in DW-066.

## Reproduction

Use a clean checkout at the cited product tree with the evidence harness available, the established Chrysalis dependencies, Chrome and Node 22.12.0. Run from the repository root. The prior directory is the separate unchanged 8ab3cb36 checkout. The measurement scripts allocate and clean temporary stores. Collect standard output separately from runtime warnings. A new run has new operational identities, allocation and timings. Historical evidence is immutable. Run serially to limit competition for memory and disk.

~~~sh
V=metamorphosis/verification/facta-ii-economy-ii
C=metamorphosis/chrysalis-i
F=$C/experiments/facta-ii
git log -1 --format=%H --diff-filter=A -- "$V/return.smp"
git diff --exit-code 2cb9b4854937b4c857a743bdf5d141d71e090047 -- "$C"
node "$V/pilot.mjs" | cmp - "$V/design-results.json"
node "$V/pilot.mjs" qualification > /tmp/fe2-replay.json
# Exit 1 is expected for the two recorded IJ4 holds. Verify the exact result.
cmp /tmp/fe2-replay.json "$V/qualification-results.json"
node --experimental-strip-types --test "$F"/{admission,checkpoint,qualification,economy-qualification,permutation}.test.mjs
node --experimental-strip-types --test "$V/probes.test.mjs"
node --experimental-strip-types --test --test-name-pattern='folder provider qualifies|a later explicit Save verifies' "$C/test/i2.test.mjs"
npm --prefix "$C" run check
node "$F/build.mjs"
FACTA_SCREENSHOT=/tmp/fe2-replay.png node --experimental-strip-types "$F/mounted.test.mjs"
node --experimental-strip-types "$V/cross.mjs"
node --experimental-strip-types --expose-gc "$V/measure.mjs" creation /tmp/fe2-no-seeds
FACTA_SKIP_NATIVE_SINGLE=1 FACTA_BENCH_SIZES=25000,100000 node --experimental-strip-types "$F/benchmark.mjs"
node --experimental-strip-types "$V/range.mjs"
for mode in prior combined; do
  for n in 50 200; do node --experimental-strip-types "$V/marks.mjs" "$mode" "$n"; done
  node --experimental-strip-types "$V/marks.mjs" "$mode" 2 4
done
node --experimental-strip-types "$V/marks.mjs" orders 50
for mode in orders values policy compact combined; do
  node --experimental-strip-types "$V/marks.mjs" "$mode" 5
done
~~~

## Isolation and specimen

Codex retained ../mutable-facta-ii-economy-ii, its dependency links and generated browser build for isolated review. The new format-4 combined Cabinet c8b3caed-267d-416c-96fb-b4ab17257f38 is at /tmp/facta-ii-economy-ii-authorial-TmrHWD. It held facta.db, WAL and SHM. The server at http://127.0.0.1:59915/ responded 200. Session access returned 403 without activation and 200 with it. The live fragment is delivered privately. On expiry, reopen this disposable store with server.mjs --open and use the new process-local activation. Do not open a historical format with this executable.

All ten previous loopback roots returned HTTP 200 before and after. Ports 58640, 61031, 65001, 65431, 56626, 56983, 57384, 62259, 55699 and 59204 each refused unauthenticated session access with 403 at return. Authenticated journeys on those older instances were not repeated. No earlier process, specimen, branch or actual research Cabinet was altered. Integration remained eb8bb150771e75d02d1662cd58326f0ba314738e and main e56b118b4cd74aeba5d781dfe76d833f6dc0eb6d. Retain the checkout and specimen pending separate disposition.

## Glossary

[Cabinet](../../ontology/glossary.md#concept-cabinet) scopes the local database. [Checkpoint](../../ontology/glossary.md#term-checkpoint) identifies acknowledged native state. [Bounded work](../../ontology/glossary.md#term-bounded-work) relates cost to the actual affected records. IJ4 is the commission's unresolved-index rule.
