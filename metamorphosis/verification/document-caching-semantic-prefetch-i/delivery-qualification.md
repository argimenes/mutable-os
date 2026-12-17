# DW-051 · focused qualification

**Satisfied on `fb54c3cadd11c0e8561a6ed4f398fcf551d97221`.** DOCUMENT-CACHING-SEMANTIC-PREFETCH-I-004 grants focused construction and qualification and conditional consolidation. The commission attachment SHA-256 is `f255b9605a6c9a47967da1df7520da1013dcd6a09f8d43b84b40147ce857725b`. Pre-implementation design and extended witness are pinned at `8520f038554c19861e91f8f1bbe5be93aedf62cd`, with runtime corresponding to `8761ec44c55d7053db98a4259bf0ff1aaa835384`. The original independent failed evidence `c4b73b8e30991715c81b989bb8ab9aebfbceed1b` is preserved. [Approved design and realised source](delivery-correction.md) · [Original witness and limits](qualification.md) · [DW-051](../../semantica/deferred.md#dw-051-cross-cohort-superseded-delivery)

| Focused control | Original executable | Corrected executable | Physical reference requests for the control |
| --- | --- | --- | ---: |
| Distinct authenticated cohorts, notice held, N+1 retained before N delivery | A resolved revision 0; cache retained revision 1 | A returned `changed`; cache retained revision 1; unrelated evidence resolved | 2 on each |
| Same revision, reverse completion | Both resolved revision 0 | Both resolved revision 0 | 2 on each |
| Admitted notice, early hit plus awaited gap | `changed`; ordinary retry returned revision 1 | Same | 1 gap, 1 explicit retry on each |
| Distinct authenticated cohorts, ordinary eviction before N delivery, notice held | A resolved revision 0 | A returned `changed` | 4 on each, including pressure and eviction-proof reads; 0 added at delivery |

In the eviction variant, 24 ordinarily authored positives were read in one batch. Their estimated combined charge was 2,210,178 bytes against the unchanged 2 MiB retention ceiling. Before pressure, B's observed lookup hit revision 1. After pressure an observed lookup dispatched a real read. Its authentic reply was held through the decisive delivery and withdrawn afterwards, so it could establish eviction without repopulating the cache. Both original cohort capabilities and the activation remained eligible, and the relevant notice remained held. The original runtime reproduced the stale-delivery failure with and without eviction. The corrected command asserted `changed` in both cases and exited successfully. [Executable witness](qualification/graph-membership.mjs) · [Original-runtime extended control](qualification/delivery-control.json) · [Corrected report](qualification/delivery-corrected.json)

The held-revision entries contain a scalar revision and interest count for an exact, actively demanded key. Source shows release at withdrawal and at outer settlement, and an outward check after the last await. Scope and notice admission retain their existing checks. There is no extra Graph request, persistent state, TTL or comparison-driven retention of field data. The observed shared-record charge was 2,047 estimated bytes. Heap, aggregate borrow pressure and elapsed benefit were outside the witness. The overlapping SDK fixture again issued zero physical Entity requests on native acquisition, neutral typing and Save. [Comparison owner](../../chrysalis-i/mutable/entity-observations.mjs#L50) · [Admission fence](../../chrysalis-i/mutable/graph-gateway.mjs#L93) · [Outward release](../../chrysalis-i/mutable/graph-gateway.mjs#L238)

Only three Graph reference runtime modules changed against the original constructed executable. The earlier stock Flint Family 1 exact-wire, digest, admission, reconstruction and Save-capture results remain at `8761ec44c55d7053db98a4259bf0ff1aaa835384`, with corresponding code. The earlier C1 authority and membership results retain their exact evidence revision, with the overlapping demand-only cases repeated through the corrected Graph boundary. DW-013 remains the independent baseline/candidate teardown limitation. [Earlier Family 1](qualification.md#family-1--exact-closed-wire) · [DW-013 provenance](construction-checks.md#existing-route-observer-teardown)

## Checks

Node 22.12.0. Eleven focused existing construction, Graph and mention-preservation tests passed on the corrected runtime. Chrysalis type checking and the Semantica inventory passed. Algorithmica made the two delivery boundaries and eviction lifetime easy to inspect. Actual source and the controlled transport/SQLite witnesses establish the outcomes.

```sh
node --experimental-strip-types metamorphosis/verification/document-caching-semantic-prefetch-i/qualification/graph-membership.mjs --delivery-correction
node --experimental-strip-types --test metamorphosis/chrysalis-i/test/caching-construction.test.mjs \
  metamorphosis/chrysalis-i/qualification/emergence-iii-b/{graph,mentions}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Qualified Knowledge identity](../../ontology/glossary.md#term-qualified-identity) — exact Cabinet, family and GUID compared under the caller's authority.
- [Witness](../../ontology/glossary.md#term-witness) — an observation pinned to scope and executable.
