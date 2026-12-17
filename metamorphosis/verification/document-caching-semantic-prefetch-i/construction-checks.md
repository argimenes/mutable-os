# Document Caching and Semantic Prefetch I · construction checks

**Executable and construction tests** `8761ec44c55d7053db98a4259bf0ff1aaa835384`. **Approval record** `eb4804a82fde802f8902ad089477cd406a1d4ea5`. The control executable is the unchanged pilot `a1a1d63959495fc0996549399dc0fc99b44b2b87`, whose runtime matches the resumed design `0b5a9872db1a98f84678a5d0d7b41f182fd63040` and accepted main `bfcbe46672d630c101e170a28563511725c6e689`. Checks below are ordinary development checks under DOCUMENT-CACHING-SEMANTIC-PREFETCH-I-002. [AS-BUILT review](construction.md) · [Original qualification proposal](resumed-qualification.md)

## Focused controls

| Workload | Construction observation | Comparison at the pilot executable |
| --- | --- | --- |
| A, in-memory Resolver and controlled checked-source response | Save A while B becomes dirty. Discard B explicitly, reopen A with a fresh epoch and one exact-token offer, then request fresh acquisition with no token offer. | The saved token was acknowledged, but reopened source saw no previous token offer. |
| B, real Graph Gateway with a controlled transport | Two observed demands use one Graph data request after ticket admission. Current demand queries again. An ordered notice invalidates and the next display request reads the new value. A second role with a refused ticket cannot read retained fields. | The second observed demand made a second data request. |
| C1, actual Native Corpus against an in-memory SQLite owner/property table | A bounded first page can be empty and have a cursor. The second page returns the final target. Changed expected token is stale and a different binding is unavailable. | No addressed native membership operation. |
| C1, real resource and Gateway adapters with controlled Graph delivery | Complete empty live membership uses zero Graph data requests. The admitted live source moves to a newer owner revision while a lookup is held, and the SDK returns stale. | No association SDK entry point. |

The focused run on Node 22.12.0 passed all 25 checks. Four are the construction controls above. Existing checks cover native pending and resident offers, exact fallback and dirty-work preservation, Graph retirement and invalidation, demand mention projection and resource-route authority. The existing mention control observes zero header reads, property reads and subscription changes from ordinary text input. The new paths install no editor callback. The candidate-only test file was copied into the isolated control checkout and run unchanged there. Both the Chrysalis TypeScript/SDK check and stock Mutable browser build passed. The Semantica validator checked 3,128 references and generated registers agreed.

```sh
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
node --disable-warning=ExperimentalWarning --experimental-strip-types --test \
  metamorphosis/chrysalis-i/test/{caching-construction,resource-route-authority}.test.mjs \
  metamorphosis/chrysalis-i/qualification/native-document-loading-i/residency.test.mjs \
  metamorphosis/chrysalis-i/qualification/emergence-iii-b/{graph,mentions}.test.mjs
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Existing route observer teardown

Separately ran the existing `route-admission-observation.test.mjs` under the same Node version on the candidate and the resumed baseline. All 20 test bodies passed on each. Both commands failed at file teardown after the 32-subscriber typing control, with late asynchronous activity throwing `TypeError: Cannot read properties of undefined (reading 'message')`. This reproduces DW-013, with the teardown cause still unresolved. [Existing test](../../chrysalis-i/test/route-admission-observation.test.mjs#L235) · [Deferred Work Register](../../semantica/deferred.md)

## Formal qualification request

Request separate authorization for the first two families of the resumed plan on this executable, limited to disposable fixtures.

1. **Closed clean wire and preservation.** One stock Flint journey on the small native Document. Reuse the accepted cold and resident controls. Witness the exact warm reopen and fresh epoch, Save A with newer B discarded, and one changed-generation/refusal or activation-retirement control. Record actual host reads and digests, body transfer, browser admission/reconstruction and estimated retention. Keep actual file receipt separate from arrangement and the Saved notice.
2. **Shared metadata and membership.** Use two overlapping native Documents with an eligible reader. Witness settled hit versus join versus physical miss, an admitted notice racing delivery, and one role or activation refusal. Compare current live membership with pinned saved membership, including a pending or partial case and neutral typing/rebase. Observe actual logical/physical/join/miss counts and bounded foreground outcomes with C1 in demand-only mode.

Reuse existing counters and timing boundaries where suitable. If they cannot distinguish the requested operation counts, return with the smallest specific probe for approval before running it. Any retained-charge result is an estimate. Formal runtime evidence, any latency result and independent acceptance remain pending. C2, Stage D and the separate restore/Save corrections are outside this request.

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence gathered under the separately approved scope.
- [Witness](../../ontology/glossary.md#term-witness) — An observation at a named executable, workload and boundary.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work constrained by an explicit unit such as property records, demanded Entity IDs or retained wire charge.
