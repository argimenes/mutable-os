# Economy II measurements

## Marked owners

The unit is an Entity-reference Standoff Property. A Segment is one identified constituent of that Property. Decimal MB, bytes and milliseconds. Stable bytes sum main database, zero-length checkpointed WAL and remaining SHM. Live bytes are the same inventory immediately before TRUNCATE. Allocation and payload come from dbstat. Raw files include schema, per-tree allocation and payload, freelist pages, physical key columns and cells, plans, typed field counts, each timed establishment, content fingerprints, page observations and sidecars. The SQLite page size is 4,096 bytes.

At 25,000 marks the combined profile saves **159,830,016 bytes (54.4%)** against a fresh format-3 run. The complete ordered native export stream hashes agree.

At 100,000 marks the combined profile saves **637,825,024 bytes (54.3%)** against a fresh format-3 run. The complete ordered native export stream hashes agree.

The [inherited 25k comparison](../facta-ii-native-admission-i/evidence/marks.json) measured 36,269,655 legacy bytes including native files, versus 294,010,880 Facta bytes. Against that historical denominator the new result is 3.70×. No extrapolation to a 100k legacy store. Fresh operation and generation IDs can change packed sizes and page splits.

| Profile and owners | Marks × fanout | Live bytes | Stable bytes | Bytes/mark | Bytes/segment | Canonical bytes | Packed record column | Record key bytes | Free pages |
|---|---|---|---|---|---|---|---|---|---|
| [prior-50](evidence/prior-50.json) | 25000 × 1 | 308653464 | 293998592 | 11759.9 | 11759.9 | 67676274 | 23662214 | 8875117 | 0 |
| [orders-50](evidence/orders-50.json) | 25000 × 1 | 227943240 | 222179328 | 8887.2 | 8887.2 | 65926674 | 22912397 | 8875117 | 0 |
| [combined-50](evidence/combined-50.json) | 25000 × 1 | 141164368 | 134168576 | 5366.7 | 5366.7 | 65926674 | 22898860 | 8875117 | 0 |
| [prior-200](evidence/prior-200.json) | 100000 × 1 | 1190449704 | 1174188032 | 11741.9 | 11741.9 | 270702124 | 94782674 | 35499817 | 0 |
| [combined-200](evidence/combined-200.json) | 100000 × 1 | 543412360 | 536363008 | 5363.6 | 5363.6 | 263703724 | 91746907 | 35499817 | 0 |
| [prior-2](evidence/prior-2.json) | 400 × 4 | 21225688 | 13459456 | 33648.6 | 8412.2 | 2999162 | 1013894 | 382813 | 0 |
| [combined-2](evidence/combined-2.json) | 400 × 4 | 11586008 | 5533696 | 13834.2 | 3458.6 | 2930378 | 992106 | 382813 | 0 |
| [orders-5](evidence/orders-5.json) | 2500 × 1 | 27794064 | 22413312 | 8965.3 | 8965.3 | 6593594 | 2281435 | 887707 | 0 |
| [values-5](evidence/values-5.json) | 2500 × 1 | 27781728 | 22409216 | 8963.7 | 8963.7 | 6593594 | 2281304 | 887707 | 0 |
| [policy-5](evidence/policy-5.json) | 2500 × 1 | 26191720 | 18137088 | 7254.8 | 7254.8 | 6593594 | 2279589 | 887707 | 0 |
| [compact-5](evidence/compact-5.json) | 2500 × 1 | 17450120 | 13590528 | 5436.2 | 5436.2 | 6593594 | 2280509 | 887707 | 0 |
| [combined-5](evidence/combined-5.json) | 2500 × 1 | 17462456 | 13594624 | 5437.8 | 5437.8 | 6593594 | 2281873 | 887707 | 0 |

### Allocated pages by responsibility in decimal MB

Anchor includes the native-only compact_source_order index, following the earlier grouping. Roles includes the remaining incidence and dictionary trees. Allocated excludes free pages and sidecars.

| Profile | Canonical | Node | Value | Anchor | Roles and tokens | Receipt | Other | Allocated | Payload |
|---|---|---|---|---|---|---|---|---|---|
| prior-50 | 51.663 | 82.887 | 71.574 | 46.891 | 37.450 | 3.289 | 0.213 | 293.966 | 259.687 |
| orders-50 | 51.651 | 82.887 | 0.082 | 46.891 | 37.450 | 2.974 | 0.213 | 222.147 | 196.150 |
| combined-50 | 51.651 | 43.450 | 0.061 | 12.542 | 23.249 | 2.978 | 0.205 | 134.136 | 117.665 |
| prior-200 | 206.598 | 329.036 | 286.888 | 187.498 | 150.528 | 13.046 | 0.557 | 1174.151 | 1041.305 |
| combined-200 | 206.545 | 172.831 | 0.164 | 50.663 | 93.667 | 11.932 | 0.528 | 536.330 | 472.729 |
| prior-2 | 2.118 | 3.674 | 3.125 | 2.769 | 1.507 | 0.152 | 0.082 | 13.427 | 11.683 |
| combined-2 | 2.118 | 1.925 | 0.020 | 0.561 | 0.643 | 0.152 | 0.082 | 5.501 | 4.750 |
| orders-5 | 5.169 | 8.344 | 0.025 | 4.710 | 3.736 | 0.307 | 0.090 | 22.381 | 19.583 |
| values-5 | 5.169 | 8.344 | 0.020 | 4.710 | 3.736 | 0.307 | 0.090 | 22.376 | 19.581 |
| policy-5 | 5.169 | 4.370 | 0.020 | 4.710 | 3.437 | 0.307 | 0.090 | 18.104 | 15.873 |
| compact-5 | 5.169 | 4.370 | 0.020 | 1.274 | 2.327 | 0.307 | 0.090 | 13.558 | 11.745 |
| combined-5 | 5.169 | 4.370 | 0.020 | 1.274 | 2.327 | 0.311 | 0.090 | 13.562 | 11.747 |

### Work and time

Owner creation includes the first explicit Save. Source reports first call and 25 warm samples of page zero. Paired times are p50 / p95. SQLite changes are total_changes deltas across creation, excluding B-tree internals. Cells are the sum of ncell over named index trees, including automatic keys, at the stable observation. Neither counts device writes. Rebuild includes required and secondary projections, with a separate canonical digest before and after.

| Profile | Changes | Index cells | Value rows | Owner creation | Source first | Source warm | Last offset page | Rebuild |
|---|---|---|---|---|---|---|---|---|
| prior-50 | 301608 | 1003275 | 50201 | 404.544 / 958.650 | 2.911 | 0.521 / 1.029 | 43.441 | 47578 |
| orders-50 | 251458 | 752525 | 51 | 367.129 / 817.221 | 7.424 | 0.457 / 0.608 | 165.926 | 173053 |
| combined-50 | 226358 | 476568 | 51 | 739.621 / 2482.781 | 55.263 | 0.477 / 0.775 | 6385.619 | 51334 |
| prior-200 | 1206511 | 4013025 | 200801 | 503.240 / 1074.604 | 11.618 | 0.531 / 0.811 | 34951.540 | 649692 |
| combined-200 | 905511 | 1906218 | 201 | 329.346 / 728.184 | 74.327 | 0.524 / 1.045 | 35402.850 | 339052 |
| prior-2 | 13261 | 43755 | 2009 | 739.974 / 739.974 | 2.478 | 0.746 / 1.571 | 1.036 | 1250 |
| combined-2 | 9651 | 20880 | 3 | 850.542 / 850.542 | 13.478 | 0.852 / 4.654 | 1.405 | 2281 |
| orders-5 | 25136 | 75275 | 6 | 572.940 / 751.403 | 5.447 | 0.452 / 1.662 | 4.215 | 4275 |
| values-5 | 25136 | 75262 | 6 | 688.579 / 1023.155 | 1.065 | 0.615 / 1.096 | 5.338 | 4668 |
| policy-5 | 25136 | 52676 | 6 | 1120.172 / 2379.275 | 4.441 | 1.055 / 11.827 | 7.649 | 5460 |
| compact-5 | 22626 | 47666 | 6 | 1095.470 / 1291.678 | 2.106 | 1.100 / 2.195 | 9.105 | 7242 |
| combined-5 | 22626 | 47673 | 6 | 960.958 / 1216.371 | 1.460 | 0.728 / 0.948 | 5.393 | 9003 |

Full sizes use 500 references per Document. Two-owner controls use 200 each with four coincident segments. The mixed discontinuous, overlapping and point specimens are correctness controls. The synthetic size series deliberately holds the type and one hot referent fixed. A heterogeneous production distribution is unmeasured. The five-owner sequence isolates successive policy changes with identical deterministic logical seeds. The order-only profile already removes structural value rows by eliminating the source fields. The value stage narrows numeric paths in the remaining sparse projection. Policy changes node, coverage and incidence trees. Compact changes subject and anchor joins. Combined adds the unique commit key. The incremental receipt tree costs one page in the small trial. Differences in compressed generation data limit attribution at page resolution.

Each profile checks first, second and last saved pages against IDs and exact single ranges, each exported Segment against the generator, a resolved header, both endpoint windows, integrity and foreign keys. Page zero and the canonical stream are checked again after rebuild. The 30-header page expands only those headers, with a temporary sort within the expansion. The continuation uses OFFSET, so deep pages walk preceding matches. Read plans are evidence of access paths. No exact VM visit counts are inferred. No vendor compression or filesystem accounting assumptions.

## Claims and scalar inquiry

[Roles](evidence/roles.json) use 256 Entities and five ordered incidences per Claim. Legacy raw SQL bulk fixtures and Facta ledger creation have different obligations. Only the owner reads are matched by ordered IDs. 25 warm samples per query, p50 / p95, legacy then Facta. The [typed series](evidence/range.json) uses the same multiplicities, a distinct growing fixture and an independent expected page for exact integer and inclusive lower bound. No legacy typed range equivalence is asserted.

| Incidences | Legacy bytes | Facta bytes | Legacy seed | Facta seed | Legacy update median | Facta update median | Facta rebuild |
|---|---|---|---|---|---|---|---|
| 25000 | 14422053 | 21172224 | 5146 | 13830 | 6.013 | 19.107 | 11430 |
| 100000 | 55644197 | 81461248 | 37253 | 53563 | 1.351 | 20.582 | 65958 |

| Incidences | Query | Legacy | Facta |
|---|---|---|---|
| 25000 | Entity inverse 8 | 2.859 / 54.917 | 1.530 / 4.293 |
| 25000 | Conjunction 2 | 4.055 / 11.373 | 2.224 / 5.297 |
| 25000 | Conjunction 3 | 3.186 / 5.018 | 2.570 / 5.193 |
| 25000 | Conjunction 5 | 5.595 / 12.238 | 2.660 / 4.797 |
| 25000 | Literal expression | 6.015 / 17.703 | 1.339 / 2.434 |
| 100000 | Entity inverse 8 | 1.345 / 1.674 | 0.884 / 1.206 |
| 100000 | Conjunction 2 | 0.781 / 1.061 | 0.701 / 0.983 |
| 100000 | Conjunction 3 | 0.879 / 1.116 | 0.718 / 1.133 |
| 100000 | Conjunction 5 | 1.041 / 1.899 | 0.850 / 1.421 |
| 100000 | Literal expression | 4.669 / 4.918 | 0.450 / 0.770 |

| Incidences | Integer predicate | Facta | Rows |
|---|---|---|---|
| 25000 | eq | 0.360 / 1.522 | 1 |
| 25000 | ge | 1.201 / 1.703 | 12 |
| 100000 | eq | 0.259 / 0.499 | 1 |
| 100000 | ge | 1.011 / 1.553 | 12 |

## Resident journey

[Format 4](evidence/native.json) and [earlier direct admission](../facta-ii-native-admission-i/evidence/direct.json) share seed 12345, logical shape and edit schedule. Each run creates its own Cabinet and checkpoint. No cross-store receipt or byte identity is inferred. Times are p50 / p95 except the single fresh child store establish, acquire, initial creation and first Save. Cold means a fresh resolver on an open store. Warm means a join while the original eligible resident lives. The child process also records wall time through export and exit. OS caches remain active. Native raw samples include min, max, individual calls, GC observations outside timing, phase times, per-edit counters and file sizes.

| Shape | n | Create | Child open | Child acquire | Previous cold | Cold | Warm | First Save | Previous Save | Save | Stable bytes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 4K × 1 | 25 | 20.533 | 45.451 | 28.423 | 1.899 / 2.911 | 2.675 / 4.996 | 0.031 / 0.094 | 13.876 | 4.336 / 5.682 | 10.871 / 38.589 | 483328 |
| 1M × 1 | 25 | 628.477 | 60.999 | 262.534 | 90.800 / 93.131 | 182.272 / 218.459 | 0.053 / 0.118 | 856.580 | 296.220 / 317.722 | 610.479 / 1328.648 | 30552064 |
| 1M across 128 | 25 | 926.467 | 243.012 | 700.905 | 118.555 / 126.383 | 364.628 / 947.964 | 0.059 / 0.233 | 76.546 | 5.765 / 19.687 | 22.495 / 76.546 | 6438912 |
| 4K + 100 shifted | 25 | 164.318 | 102.389 | 288.550 | 29.102 / 38.314 | 69.958 / 113.019 | 0.045 / 0.133 | 294.775 | 53.499 / 95.087 | 157.807 / 294.775 | 1228800 |
| 4K × 16 | 8 | 45.437 | 85.831 | 171.848 | 10.360 / 11.038 | 34.199 / 57.915 | 0.060 / 0.868 | 24.079 | 4.343 / 5.992 | 4.772 / 24.079 | 692224 |
| 4K × 128 | 8 | 750.895 | 142.490 | 478.221 | 73.207 / 78.221 | 151.406 / 273.773 | 0.048 / 1.069 | 20.293 | 5.860 / 7.672 | 11.509 / 21.186 | 3080192 |
| 4K × 480 | 8 | 3607.676 | 140.591 | 1431.275 | 275.238 / 286.547 | 785.332 / 1239.214 | 0.099 / 0.406 | 145.614 | 7.350 / 9.738 | 24.089 / 145.614 | 11476992 |
| 16 + remote 250 | 8 | 653.930 | 65.145 | 378.587 | 98.613 / 99.806 | 194.144 / 286.051 | 0.047 / 0.163 | 14.245 | 6.546 / 11.002 | 6.912 / 18.720 | 2707456 |
| 16 + 1k Entities | 8 | 58.124 | 32.924 | 77.624 | 10.460 / 11.180 | 22.178 / 26.980 | 0.044 / 0.103 | 14.682 | 10.485 / 20.166 | 8.403 / 14.682 | 2342912 |

The same one-Block edit read one text, wrote two canonical records and took no full snapshot or unrelated owner inventory. Shifting 100 references wrote 102 canonical records. Separate traces expose projection and packed bytes. All 140 post-edit explicit exports matched resident capture outside Save timing. The independent cross-format and seed checks are separate from this shared capture oracle.

## Interpretation and limits

Apple M1, 8 GiB, macOS, Node v22.12.0, better-sqlite3 SQLite 3.50.4, WAL, synchronous FULL, foreign keys on. The mounted control used Chrome 159.0.8154.113. The 25k prior run preceded the order-only and combined runs. The 100k prior run started before the corresponding combined run. Other trials overlapped, including rebuilds, SQLite integrity checks, role seeding and native samples. Memory pressure and synchronous I/O were visible. Runs follow the inherited deterministic order for reproducibility. These are noisy single-machine observations, without randomisation, forced cold caches or isolated CPU. They support storage and work comparisons. A latency ranking would require a quieter paired run.

The last OFFSET page was slow. At 25k the fresh prior recorded 43 ms and combined recorded 6.39 seconds. At 100k the prior recorded 34.95 seconds and combined 35.40 seconds. The query joins matching headers and bindings before the offset. A bounded output and indexed plan cannot establish cheap deep navigation. These are single observations under load. Consider keyset continuation if deep navigation is needed. A cursor change would need a separate compatibility decision.

The new 25k bulk creation and the exceptionally large single-Block Save both regressed in elapsed time against their respective comparisons. The ledger still retains exact immutable request and result bytes after amendments. Packed component counts and duplicate upper bounds are in receipt fields. No expiry or deduplication was adopted. Timing varies with unrelated Knowledge even when observed canonical work stays fixed. Cache state, GC, checkpointing and competing I/O are plausible contributors, without attribution to any one cause. No numerical acceptance threshold is proposed.

## Glossary

[Cabinet](../../ontology/glossary.md#concept-cabinet) is a local store. [Checkpoint](../../ontology/glossary.md#term-checkpoint) is the acknowledged generation. [Text gap](../../ontology/glossary.md#term-text-gap) counts scalar boundaries from zero. K and M in text shapes mean 4,096 and 1,048,576 scalars for 4K and 1M respectively.
