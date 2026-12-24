# Facta II Economy I comparative evidence

Node 22.12.0, SQLite 3.50.4, Apple M1, 8 GB RAM. Disposable generated fixtures; 25 warm read samples, first read after owner reopen with OS cache retained. Legacy semantic bulk population uses raw fixture SQL, while scoped updates use actual owners. SQLite WAL/FULL, existing FTS, equivalent logical facts and exact returned page IDs are retained. Seven existing specimens continued running. Principal executable 5bae66a1b5d972bf3b411d911083d6bdd561ac30; supplemental matrix and final selected executable bb1b590919fbe9c9c6220573d6aaf75e24948762. The second adds a neutral trace profile, benchmark-only receipt trial and fan-out/accounting scripts. Selected format payloads, required projections, writer and Gateway are the same. The unmodified first Facta owner was loaded from published checkout 801795979af1ab6076f57a4608ce218ed3b5b385 with executable files identical to 59595e60ba8514f74d6eed58fa1ac3a137c13931.

## Role incidence growth

Identical 2,000/5,000/20,000 Claims × five identified participant incidences and 256 Entities. Stable totals follow TRUNCATE checkpoint, live totals include sidecars. The raw data records exact IDs, raw samples, query plans, establishment/reopen, scoped updates, fixture generation, independent canonical export fingerprints before/after rebuild, table/index dbstat, page count, free pages, row counts, RSS and work counters. Detailed legacy role allocations are retained for the supplemental 25,000 trial; the other two sizes have aggregate legacy inventory. The native mark corpus has detailed legacy allocation. All byte figures below use decimal MB.

| Incidences | Legacy stable MB | First Facta stable MB | Economy stable MB | First Facta live MB | Economy live MB | Rebuild first / Economy ms |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10,000 | 6.42 | 30.50 | 12.37 | 52.17 | 24.52 | 912.7 / 833.2 |
| 25,000 | 14.42 | 74.22 | 29.05 | 123.88 | 55.13 | 2333.6 / 2054.1 |
| 100,000 | 55.64 | 294.61 | 112.29 | 485.75 | 207.66 | 19001.6 / 8824.6 |

| Incidences | Predicate | Legacy p50 / p95 ms | First Facta p50 / p95 ms | Economy p50 / p95 ms |
| ---: | --- | ---: | ---: | ---: |
| 10,000 | Entity inverse 8 | 0.597 / 0.828 | 0.306 / 0.534 | 0.335 / 0.567 |
| 10,000 | Conjunction 2 | 0.531 / 0.638 | 0.312 / 0.355 | 0.339 / 0.381 |
| 10,000 | Conjunction 3 | 0.549 / 0.636 | 0.339 / 0.378 | 0.380 / 0.470 |
| 10,000 | Conjunction 5 | 0.584 / 0.613 | 0.386 / 0.394 | 0.453 / 0.473 |
| 10,000 | Literal expression | 0.979 / 1.391 | 0.417 / 0.534 | 0.408 / 0.425 |
| 25,000 | Entity inverse 8 | 0.631 / 0.806 | 0.322 / 0.346 | 0.358 / 0.388 |
| 25,000 | Conjunction 2 | 0.656 / 0.782 | 0.435 / 0.529 | 0.468 / 0.523 |
| 25,000 | Conjunction 3 | 0.674 / 0.847 | 0.467 / 0.554 | 0.516 / 0.564 |
| 25,000 | Conjunction 5 | 0.682 / 0.792 | 0.516 / 0.656 | 0.594 / 0.629 |
| 25,000 | Literal expression | 1.569 / 1.681 | 0.408 / 0.424 | 0.416 / 0.510 |
| 100,000 | Entity inverse 8 | 1.139 / 1.240 | 0.540 / 0.794 | 0.654 / 0.717 |
| 100,000 | Conjunction 2 | 0.737 / 0.829 | 0.488 / 0.611 | 0.535 / 0.708 |
| 100,000 | Conjunction 3 | 0.732 / 0.882 | 0.543 / 0.616 | 0.609 / 0.718 |
| 100,000 | Conjunction 5 | 0.845 / 0.962 | 0.622 / 0.762 | 0.753 / 0.860 |
| 100,000 | Literal expression | 4.438 / 4.610 | 0.421 / 0.461 | 0.415 / 0.441 |

| Incidences | Legacy / first / Economy owner reopen ms | Legacy / first / Economy mean scoped update ms | Legacy / first / Economy establishment ms |
| ---: | ---: | ---: | ---: |
| 10,000 | 42.709 / 0.886 / 0.908 | 1.395 / 2.185 / 2.016 | 82.246 / 4.497 / 4.072 |
| 25,000 | 99.951 / 1.497 / 0.863 | 1.191 / 1.938 / 2.236 | 63.317 / 3.189 / 3.445 |
| 100,000 | 908.377 / 1.756 / 1.790 | 1.046 / 3.791 / 2.357 | 67.637 / 3.917 / 26.999 |

Exact lexical canonical ordering agrees with the aligned fixture expression order. Compact joins increase some warm query costs; inverse and literal remain fast compared with legacy. Returned page and batched role summaries do not bound all internal SQL matching work. FTS timings are retained against the same Facta FTS profile; numeric/range has no equivalent legacy predicate.

## Isolated physical factors at 25,000 incidences

One representation factor changes at each ablation. Trace retains uncompressed/indexed first-format behavior for measuring native phases. All profiles use the same authored role fixture and scoped operations.

| Profile | Stable MB | Live MB | Receipt request stored MB | Rebuild ms | Five-role p50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| baseline | 74.22 | 123.88 | 14.56 | 2333.6 | 0.516 |
| addresses | 51.11 | 77.24 | 14.56 | 1897.4 | 0.597 |
| receipts | 59.13 | 108.76 | 0.44 | 2491.5 | 0.517 |
| records | 67.25 | 116.91 | 14.56 | 2350.1 | 0.520 |
| combined | 29.05 | 55.13 | 0.44 | 2054.1 | 0.594 |

### E01 address projection
- baseline: 32.16 MB incidence-related tables and indices including dictionary where relevant. Individual allocations are in raw evidence.
- addresses: 9.08 MB incidence-related tables and indices including dictionary where relevant. Individual allocations are in raw evidence.
- combined: 9.08 MB incidence-related tables and indices including dictionary where relevant. Individual allocations are in raw evidence.

At 25,000, 1 family and 5 role names occupy 465,000 repeated characters in the incidence rows. Further role/family interning may reduce replicated index keys but introduces translation and indexing costs. It remains a proposed optional investigation. Retain E01 for the witnessed profile.

### E02 receipts
- baseline: 37 operations, logical request/result 14.56/0.97 MB, stored request/result 14.56/0.97 MB, receipt table/index allocation 15.60 MB.
- receipts: 37 operations, logical request/result 14.56/0.97 MB, stored request/result 0.44/0.02 MB, receipt table/index allocation 0.51 MB.
- combined: 37 operations, logical request/result 14.56/0.97 MB, stored request/result 0.44/0.02 MB, receipt table/index allocation 0.51 MB.

Actual rolled-back same-database content-addressed alternative: 74 immutable full components, 74 unique; exact original request/result and authority reconstructed. 15,630,336 B vs original 15,597,568 B, construction 22.82 ms and verification 62.35 ms. No duplicate component in this corpus. Initial streaming iterator was refused by the database driver; bounded four-row detached pages corrected the trial, which rolls back all its tables. Choose exact packing; defer fine-grained content separation. No digest-only receipt, expiry or GC.

### E03 canonical record encoding
- baseline: 10.53 MB record allocation, 8.90 MB exact logical export, export 612.1 ms. Independent decoded fingerprints match across rebuild.
- records: 3.56 MB record allocation, 8.90 MB exact logical export, export 787.4 ms. Independent decoded fingerprints match across rebuild.
- combined: 3.56 MB record allocation, 8.90 MB exact logical export, export 627.2 ms. Independent decoded fingerprints match across rebuild.

Exact UTF-8 canonical TEXT or versioned raw-DEFLATE BLOB with original length and content hash. Compress only at 256 bytes or more and actual net savings including the 40-byte header. Decode bounded by the existing 16 MiB inert parser limit; check original content digest and valid UTF-8, then canonical syntax. The previous writer advertised 32 MiB request bytes although its replay parser admitted 16 MiB; this profile refuses larger requests at admission. Logical digest is preserved; the header also hashes decoded original bytes. No separate compressed-bit checksum is asserted. Receipt result also has an exact logical digest. Compact typed binary grammar deferred. Compression is economical here, but native large-text packing adds cost.

## Repeated native Save and owner-local work

Actual native resolver with legacy folder, preserved first Facta or Economy physical provider. Generated varied non-ASCII content uses 4,096 and 1,048,576 scalars rather than an exact UTF-8 byte count, and the data includes UTF-16 and UTF-8 sizes. 25 subsequent manual Saves per size/principal profile, eight for many-Block and marked cases; three reopens per fresh binding. Independent five-sample repeat uses fresh fixtures in alternate order. Small changed-set Block case and 100-mark insertion/deletion case count actual rebased extents. No database write during local edit.

| Scalars / Blocks / marks | Samples | Legacy p50/p95 ms | First Facta p50/p95 ms | Economy p50/p95 ms |
| --- | ---: | ---: | ---: | ---: |
| 4,096 / 1 / 0 | 25 | 9.581 / 12.303 | 4.381 / 7.724 | 5.527 / 9.477 |
| 1,048,576 / 1 / 0 | 25 | 32.788 / 34.647 | 296.104 / 313.799 | 368.861 / 395.490 |
| 1,048,576 / 128 / 0 | 8 | 31.750 / 38.744 | 150.894 / 160.372 | 170.501 / 180.018 |
| 4,096 / 1 / 100 | 8 | 9.774 / 11.201 | 79.212 / 91.931 | 88.280 / 93.827 |

| Shape | Legacy / first / Economy stable MB | Legacy / first / Economy edit median ms | Legacy / first / Economy reopen median ms |
| --- | ---: | ---: | ---: |
| 4,096/1/0 | 0.01 / 0.61 / 0.49 | 0.107 / 0.083 / 0.092 | 11.845 / 12.139 / 12.916 |
| 1,048,576/1/0 | 1.21 / 39.41 / 30.57 | 0.083 / 0.102 / 0.100 | 75.664 / 136.325 / 137.732 |
| 1,048,576/128/0 | 1.27 / 7.95 / 6.16 | 0.103 / 0.096 / 0.105 | 75.667 / 162.279 / 172.886 |
| 4,096/1/100 | 0.06 / 4.82 / 1.67 | 0.132 / 0.218 / 0.127 | 13.204 / 41.520 / 44.396 |

| Large Block, 5-Save fresh ablation or repeat | Subsequent Save p50 ms | Stable MB |
| --- | ---: | ---: |
| trace | 203.61 | 13.78 |
| addresses | 329.89 | 13.79 |
| receipts | 528.95 | 12.14 |
| records | 365.75 | 13.45 |
| legacy, repeat | 26.93 | 1.21 |
| baseline, repeat | 196.20 | 13.77 |
| combined, repeat | 244.30 | 11.82 |

Do not compare five-Save accumulated bytes with the 25-Save principal totals. Short ablations and repeat reveal substantial timing variance. Storage traces retain original scalar edit, initial Save, capture/queue entry, replace wall, individual Save and reopen samples, affected rows, encoded bytes and WAL inventories.

| Economy shape | Save entry p50 ms | Visited records | Changed records | Owner read p50 ms | Parse/split/reconstruct/compare p50 ms | Commit wall p50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4,096/1/0 | 0.09 | 4 | 2 | 1.25 | 0.15 / 0.09 / 0.05 / 0.22 | 3.49 |
| 1,048,576/1/0 | 4.74 | 4 | 2 | 64.31 | 7.60 / 11.25 / 4.65 / 15.13 | 253.37 |
| 1,048,576/128/0 | 3.49 | 258 | 2 | 96.83 | 9.03 / 10.57 / 3.85 / 21.90 | 11.73 |
| 4,096/1/100 | 0.43 | 204 | 102 | 30.06 | 1.53 / 0.71 / 0.65 / 7.38 | 46.35 |

Save entry is synchronous capture/scheduling proxy; individual nested phases overlap and must not be summed. Reservation includes actual commit with SQLite FULL; fsync alone is unobserved. Under 128 Blocks two independent changed records still require visiting 258. A real mark shift changes 102 records. The neutral trace supplies the matched no-packing phase observation. E04 remains an explicit full-capture limitation and private owner-boundary proposal. [Boundary investigation](native-delta-boundary.md).

## 25,000 saved references

50 native Documents × 500 marks, actual Save plus legacy projection from exact acknowledged wire. Matching 30 Document/property identities and scalar extents after owner reopen. Corpus generation/reassessment beyond the direct owner projection remains outside timing. Stable total includes DB/checkpoint files; pre-reopen live includes full WAL/SHM inventory.

| Profile | Legacy stable MB | Facta stable MB | Facta live MB | Legacy Save + projection ms | Facta Save ms | Legacy p50/p95 ms | Facta p50/p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| baseline | 36.27 | 549.61 | 569.61 | 1222.9 + 518.7 | 14791.6 | 0.330 / 0.913 | 0.300 / 0.399 |
| combined | 36.27 | 293.94 | 308.59 | 1059.5 + 472.0 | 12335.3 | 0.237 / 0.276 | 0.247 / 0.360 |

Separate high-fan-out case uses 30 schema-2 marks with 16 identified segments each. Matching rows without fabricated single extents; Economy median 1.376 ms. Version 1 correctly refused initial multi-segment fixture, repaired with explicit native schema-2 ownership. Earlier matched run retained as independent observation. Actual plans use the partial native text-order index and indexed target dictionary lookup. CPU/peak process reports for the repeated 25,000-mark pair include both legacy and Facta fixture construction, queries and verification. Principal role/native runs have observed RSS and wall phase timings, no isolated CPU/peak counters. No million-scale probe warranted by this evidence.

## Glossary

- [Bounded work](../../ontology/glossary.md#term-bounded-work) — affected-unit processing as unrelated or matching data grows.
- [Projection](../../ontology/glossary.md#concept-projection) — derived lookup data rebuildable from canonical bytes.
- [Checkpoint](../../ontology/glossary.md#term-checkpoint) — captured acknowledged owner generation.
