# Comparative cost · FII-B01

Node 22.12.0, SQLite 3.50.4, Apple M1, 8 GB RAM. Disposable equivalent generated fixtures, 25 warm samples per read, first observation after owner reopen separately measured without purging OS caches. The benchmark retained exact returned IDs and plans. Timings are machine-specific and the levels differ in physical record and audit overhead.

Role/checkpoint executable `ea3d3e0109aa1f4354aa54a1be9c5b060c26c1b7`. Source ordering correction `59595e60ba8514f74d6eed58fa1ac3a137c13931` touches only source discovery and its separate test. [Raw role and checkpoint observations](evidence/role-and-checkpoint-benchmark.json).

## Role incidence growth

2,000, 5,000 and 20,000 Claims each have five independently identified role incidences plus 256 Entities. Legacy fixture construction directly seeds the old tables without the per-record receipt/attribution work. Facta seeds through its actual bounded writer and ledger. Measured reads use the existing legacy CARDex reader and current inert Facta query with exact returned IDs and the same 8/12-row pages. Figure pairs are legacy / Facta; all times in milliseconds.

| Incidences | Inverse median | 2 roles median | 3 roles median | 5 roles median | Literal median | Mean scoped update |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10,000 | 0.564 / 0.306 | 0.554 / 0.313 | 0.561 / 0.338 | 0.585 / 0.381 | 0.989 / 0.415 | 1.452 / 2.130 |
| 25,000 | 0.628 / 0.331 | 0.621 / 0.448 | 0.693 / 0.478 | 0.701 / 0.566 | 1.599 / 0.430 | 1.014 / 2.299 |
| 100,000 | 1.132 / 0.520 | 0.731 / 0.478 | 0.779 / 0.554 | 0.829 / 0.623 | 4.514 / 0.414 | 1.420 / 2.347 |

| Incidences | Established ms | Owner reopen ms | After WAL checkpoint MB | Before checkpoint MB | Facta rebuild ms | Facta process RSS MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10,000 | 95.30 / 3.71 | 42.69 / 0.91 | 6.42 / 30.50 | 6.69 / 52.17 | 900.5 | 241.3 |
| 25,000 | 68.10 / 3.41 | 100.89 / 0.83 | 14.42 / 74.22 | 14.69 / 123.88 | 2304.1 | 262.5 |
| 100,000 | 70.37 / 3.13 | 1499.07 / 2.91 | 55.64 / 294.61 | 55.92 / 485.75 | 14648.3 | 190.1 |

At 100,000 role incidences, stable post-checkpoint allocation was 5.29× the legacy database directory and live pre-checkpoint inventory was 8.69×. These are different economic observations. Facta allocation measured via SQLite dbstat includes 61.7 MB receipts, 41.3 MB canonical records and substantial repeated exact-address incidence index keys. These costs motivate a narrower receipt encoding and compact internal address/index-key projection, retaining canonical meaning and identity. The benchmark does not establish an approved representation change.

At 100,000, inverse first-read latency was 5.444 / 7.607 ms. Two-role warm p95 was 0.940 / 0.541 ms. Individual distributions and plans appear in the raw evidence. Per normal query the Facta path charges one candidate page, one node batch and one incidence/label batch. The qualified reverse role index serves the conjunctive role subqueries; actual Facta plan is recorded. This is neither a bound on SQLite's internal matching work nor a page-length-independent assertion.

Broad Facta-only FTS phrase median at 100,000 incidences was 35.33 ms. This separate query has no equivalent legacy full-text profile. Numeric predicates and exact range checks have semantic witnesses; the legacy semantics lack an equivalent numeric query profile. Facta rebuild reads canonical rows and restores all required derived projections with separate secondary publication; the legacy store has no comparable unified rebuild. Facta metrics name attempted canonical writes, projection rows, parse/serialize time, commits and RSS; total RSS includes the process and prior workload. All bulk times (legacy raw fixture and Facta actual ledger) are retained separately.

## Native checkpoint

Actual resident native runtime using the legacy local file provider or the experimental sole Facta provider. Both edit one Unicode scalar and Save explicitly. ASCII generated blocks make scalar and UTF-16 counts identical here. Single observation per path/size. No foreground database write occurs during the local edit. Reported directory bytes include SQLite sidecars for Facta.

| Size | Path | Initial create + Save ms | One scalar edit ms | Subsequent Save ms | Reopen ms | Durable directory bytes |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 4,096 | legacy-file | 64.04 | 1.617 | 45.66 | 13.39 | 4,909 |
| 4,096 | facta | 6.53 | 0.378 | 4.89 | 11.34 | 592,016 |
| 1,048,576 | legacy-file | 63.98 | 0.583 | 16.78 | 52.74 | 1,049,389 |
| 1,048,576 | facta | 107.43 | 0.751 | 150.17 | 91.25 | 9,428,120 |

The 1 MiB Facta checkpoint is materially more expensive. The current native capture provider still receives a full wire image and parses, reconstructs and compares it before recording changed constituents. The TextBlock itself and the receipt carry substantial changed bytes. There is no editor typing persistence path. This cost is a reason to investigate a genuinely owner-local delta checkpoint representation with an explicit recovery/identity design before considering production adoption.

## Native saved-mark corpus

50 actual native Documents, each with 500 identified marks, 25,000 references to the same qualified Entity. Both resolvers admit and Save identical logical files; the legacy source projection is published using its actual admitted bytes, generation and existing `publishNativeStandoff` operation. The timed read is the existing saved-source projection and the Facta source page, with exact matching 30 property identities, Document identities and scalar extents. Legacy corpus inventory and generation revalidation are outside the timed scope.

The first source query used the joined header key for ordering. The SQLite plan on a disposable specimen used the qualified role index and owner-scope index, but also a temporary B-tree for ORDER BY. Changing to the identical indexed incidence record key removes the temporary sort while preserving result identity/order. The final 25,000-reference query plan in the raw evidence confirms the qualified role covering index and the two bound lookups. Results are retained at both actual executable revisions.

| Source query snapshot | Legacy median ms | Facta median ms | Legacy p95 ms | Facta p95 ms | Legacy first ms | Facta first ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |

| Before ordering correction | 0.392 | 42.343 | 0.471 | 47.077 | 2.369 | 899.883 |
| After ordering correction | 0.402 | 0.385 | 0.693 | 0.489 | 2.137 | 4.621 |

With the ordering correction, 50 Document create-and-Save operations took 1316.9 ms for the legacy native file writer plus 733.2 ms for its saved-source publication, versus 20041.8 ms for Facta. Live file inventory was 40.33 MB legacy and 569.61 MB Facta (including SQLite sidecars), a ratio of 14.12×. These write and footprint costs remain the significant negative result for this workload. Source pages use bounded header and segment batches; later offset pages still pay preceding-index traversal and a high-fan-out multi-segment mark may cost more than a simple reference.

[Raw pre-correction saved mark comparison](evidence/saved-marks-before.json) · [Raw corrected saved mark comparison and actual query plan](evidence/saved-marks-after.json).

## Recommendation

Revise the storage encoding and examine an owner-local native delta boundary before a production proposal. The single-store representation and semantic distinctions are viable in the witnessed profile. Its durable cost, full captured-image checkpoint work, and large exact-address incidence projections require economic design. Explicit further qualification would be needed for extensions, native/Workspace restoration, partial or unavailable sources, additional query comparison semantics and actual full Gateway coverage. The optional million-scale growth probe was omitted because the 100,000 and 25,000-reference probes already expose meaningful growth and write cost.

## Glossary

- [Bounded work](../../ontology/glossary.md#term-bounded-work) — measurement of work as unrelated or matching data grows.
- [Projection](../../ontology/glossary.md#concept-projection) — SQLite lookup representation rebuildable from canonical records.
- [Text gap](../../ontology/glossary.md#term-text-gap) — authored Unicode scalar boundary.
