# Checkpoint I · measured work

The final [native run](evidence/native-final.json) used 373d7a3a369ae0ee39b412e36c11d9d569b51434. [First run](evidence/native.json) at bc09c2832b977e6b6474ecd0999773c7da9a5df3 preceded the checked-source exclusion and new membership ordering checks. Both series verified every subsequent Save against a separate full owner capture. The final series overlapped some typecheck and browser qualification work. Timings are observations on this machine, including scheduling and possible GC noise. There is no latency threshold.

## Actual manual Save

Milliseconds from lease Save through promise settlement. Cells show median / p95. The last column gives the final range. [Stock local folder](evidence/legacy.json) and [full-wire Economy](evidence/combined.json) were rerun separately in the preserved Economy checkout. Same varied contents, seeds and owner commands, separate disposable bindings. Each control took 25 successive measurements for single-Block cases and eight for partitioned and marked cases. Checkpoint took 25 for each. The harness reports the upper middle sample and nearest rank p95. An eight-sample p95 is its maximum.

| Shape in Unicode scalars | Folder | Economy | Checkpoint | Checkpoint min–max |
|---|---:|---:|---:|---:|
| 4,096 in one Block | 13.53 / 18.52 | 5.40 / 8.10 | 5.27 / 7.58 | 3.21–10.71 |
| 1,048,576 in one Block | 35.11 / 41.34 | 384.50 / 688.09 | 317.12 / 614.32 | 280.87–762.18 |
| 1,048,576 in 128 Blocks | 34.41 / 45.44 | 175.38 / 222.56 | 5.48 / 21.74 | 4.18–24.01 |
| 4,096 with 100 shifted extents | 11.54 / 12.19 | 162.84 / 264.72 | 57.73 / 86.49 | 51.87–151.85 |

The 128-Block median fell by 169.90 ms against Economy. A single large TextBlock still costs about nine times the folder median. The first Checkpoint series measured 4.72 and 304.42 ms respectively. The controls retain their storage contracts. Folder timings exclude an independent derived index, while both graph profiles include synchronous secondary publication. Extra Undo/Redo probes in Checkpoint precede the sample loop, restore identical content and advance owner revision. Checkpoint also runs explicit oracle comparisons between timed samples. Cache and revision digits can differ.

## Fixed changed content

The same 4,096 scalars in the first TextBlock receive alternating X/Y at gap 10. Each fixed-growth case has eight samples. 480 text members plus root, edges and binding fit within the inherited 1,024-change initial admission cap. The 100-mark case separately inserts and deletes at zero.

| TextBlocks | Additional data | Median / p95 ms | Initial create and Save ms | Cold resolver reopen median ms | Explicit export median ms |
|---:|---|---:|---:|---:|---:|
| 1 | none | 5.27 / 7.58 | 17.70 | 13.33 | 1.71 |
| 16 | 15 other Blocks | 4.03 / 5.31 | 28.05 | 25.47 | 10.32 |
| 128 | 127 other Blocks | 4.94 / 33.77 | 203.00 | 128.00 | 81.00 |
| 480 | 479 other Blocks | 3.80 / 3.96 | 844.80 | 444.03 | 272.79 |
| 16 | 250 marks on a different Block | 3.33 / 22.71 | 189.95 | 119.80 | 87.95 |
| 16 | 1,000 additional Knowledge entities | 3.44 / 38.98 | 29.89 | 24.81 | 10.32 |

Every unmarked target Save read text once, charged eight runtime Block lookups, captured only the target and binding, and wrote two canonical rows. Five existing canonical reads include Actor checks twice, binding twice and prior text once. Affected-only snapshot was 5,014 UTF-8 bytes across fixed-growth samples. Owner scans, full captures and semantic inventories during these Saves were zero. The affected Block query visits its own extent index. The separate 100-mark case captured 202 records, wrote 102 and read 105, including 100 prior segments. Header bodies survived unchanged. SQLite page costs, FTS maintenance and unrelated allocations of the test process remain outside the constituent set. The physical key lookup [plan](evidence/qualification.tap) uses facta_native_binding. No deferred work is scheduled by this path.

## Where time and space went

The large single and partitioned cases spent 8.89 / 0.16 ms in synchronous capture, 14.89 / 0.30 ms preparing affected records, 288.68 / 4.64 ms inside commit and 3.40 / 0.09 ms acknowledging. Within commit, request encoding took 16.34 / 0.33 ms, reservation 174.49 / 3.31 ms, validation 82.02 / 1.42 ms, receipt processing 37.81 / 0.39 ms, secondary publication 90.80 / 0.92 ms. Nested medians overlap. Codec, projection and packing counters overlap these times. No independent fsync timing. Header and target digest cost sits in record preparation and basis update. A lost-response case spent 2.10 ms in receipt reconciliation. The [queue traces](evidence/qualification.tap) include individual waits and refusal outcomes.

Ordinary dispatch medians for small, large, partitioned and marked were 0.072, 0.131, 0.147 and 0.084 ms. Large single-Block Undo and Redo medians were 0.116 and 0.100 ms over five probes. The 4,096-scalar case retained two journal keys with a 28-byte JSON key encoding and two UTF-16 history units after the first substitution. This is a payload proxy. It excludes JS map/closure overhead, held history objects and the separate per-resident version index. The samples include counts and owner history gauges, process RSS at case end, and detached capture bytes. There was no isolated heap or CPU profiling. Confirmed captures released all pending keys absent subsequent changes.

| Shape | Live MB | Stable MB | WAL MB before truncation | Accumulated packed request MB | Median packed canonical / receipt bytes per Save |
|---|---:|---:|---:|---:|---:|
| Small | 4.64 | 0.49 | 4.17 | 0.12 | 4,608 / 4,978 |
| Large single | 37.89 | 30.57 | 7.32 | 23.17 | 890,844 / 891,390 |
| Large partitioned | 12.96 | 7.03 | 5.92 | 1.12 | 8,166 / 8,545 |
| Marked | 6.84 | 1.91 | 5.00 | 0.27 | 57,078 / 11,086 |

Decimal MB include sidecars as present. Stable is directory allocation by file length after WAL truncation. WAL size is a footprint, packed bytes are write proxies, and neither measures device writes. The single large case pays full changed payload and immutable request retention. More repeated Saves in the last two Checkpoint workloads also accrue more receipts than the eight-sample controls. Explicit export costs 81.79 ms for large single and 130.72 ms partitioned. Initial establishment costs 288.80 and 596.93 ms. Three cold resolver reopens on an open store with OS cache retained measured 312.30 and 409.87 ms median against 171.46 and 195.08 ms in Economy. Rebuilding the verified resident basis and full validation on open are material regressions.

## Graph controls

[Role samples and exact ordered IDs](evidence/role.json) and [source page, plans and retained extents](evidence/marks.json) ran at 6309db60a4fd337bb31b014edc20b8156123138f. Later edits added private extent inspection, trace counters and guards. The role evaluator, source-page selection and physical indexes are unchanged. These scoped controls are pinned separately. The comparison checks ordered identities with legacy on each selected predicate and owner/property/range on the first 30 sources.

| Workload | Legacy stable MB | Checkpoint stable MB | Legacy median / p95 ms | Checkpoint median / p95 ms |
|---|---:|---:|---:|---:|
| 25,000 roles, Entity inverse | 14.42 | 29.05 | 0.668 / 0.872 | 0.361 / 0.591 |
| 100,000 roles, Entity inverse | 55.64 | 112.29 | 1.175 / 1.474 | 0.686 / 0.796 |
| 100,000 roles, five predicates | 55.64 | 112.29 | 0.852 / 0.921 | 0.801 / 0.910 |
| 100,000 roles, literal expression | 55.64 | 112.29 | 4.537 / 4.616 | 0.449 / 0.507 |
| 25,000 saved marks | 36.27 | 294.01 | 0.370 / 0.471 | 0.388 / 0.558 |

The last comparison uses 50 owners with 500 marks each. Legacy projects from verified files with corpus reassessment excluded. Initial bulk role loading uses different admission paths and has no comparative throughput claim. Economy previously occupied 112.29 and 293.94 MB. The checkpoint change preserves that approximate footprint. The proposed future budget is structural first. Preserve one changed TextBlock read, binding and affected rows with no owner pass. Separately consider cold-basis construction, repeated large-value conversion, FTS and receipt growth before choosing numerical targets. No million-scale probe, chunking, receipt expiry or new service scheduling.

## Glossary

[Bounded work](../../ontology/glossary.md#term-bounded-work) measures real work as unrelated data grows. [Checkpoint](../../ontology/glossary.md#term-checkpoint) is the captured content confirmed by Save. [Text gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars.
