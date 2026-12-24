# Reconsideration I · one matched SQLite comparison

On an Apple M1 with 8 GiB, Node 22.12.0 and SQLite 3.50.4, run [measure.mjs](measure.mjs) serially with Node's --experimental-strip-types option and arguments prior, current, then current inquiry for the isolated query correction. See [pins and limits](review.md). Each fresh Cabinet used WAL, FULL synchronous mode, foreign keys and 4,096-byte pages. Fifty Documents each carry 500 single-segment Entity references and 1,000 ASCII bytes of repetitive text. The fixture has 50,202 current records and 75,150 incidences. Claims and edits follow the marked snapshot.

Bytes unless specified. Tree rows partition main-file pages using dbstat, including internal space and implicit indexes. Payload rows overlap these totals. Encoded kinds show mean / upper middle / maximum. Timings show three observations in milliseconds with the median in bold.

| Measure | [Economy II](evidence/prior.json) | [Reconsideration I](evidence/current.json) |
|---|---:|---:|
| **Stable total** | **134,168,576** | **66,584,576** |
| Main / shared memory / WAL after truncate | 134,135,808 / 32,768 / 0 | 66,551,808 / 32,768 / 0 |
| Free pages / WAL bytes before truncate | 0 / 6,995,792 | 0 / 5,644,432 |
| Tree · bodies, envelope and primary lookup | 51,650,560 | 20,533,248 |
| Tree · address tokens and uniqueness | 9,195,520 | 20,271,104 |
| Tree · node, owner, binding and classification | 43,450,368 | 5,681,152 |
| Tree · incidences, inverse, role and saved order | 19,181,568 | 14,733,312 |
| Tree · extents and range access | 7,413,760 | 5,095,424 |
| Tree · typed values | 61,440 | 61,440 |
| Tree · text and coverage | 155,648 | 155,648 |
| Tree · receipts | 2,977,792 | 0 |
| Tree · schema, metadata and any empty media trees | 49,152 | 20,480 |
| All tree payload / encoded bodies / logical key UTF-8 | 117,665,581 / 22,899,292 / 8,875,117 | 58,037,656 / 11,672,387 / 8,875,117 |
| Stable mean per mark / per current record | 5,366.74 / 2,672.57 | 2,663.38 / 1,326.33 |
| Encoded mean per mark with segment | 912.64 | 464.81 |
| Header × 25,000 | 418.07 / 418 / 420 | 198.65 / 199 / 200 |
| Segment × 25,000 | 494.56 / 495 / 497 | 266.15 / 267 / 269 |
| DocumentBlock × 50 | 354.52 / 355 / 356 | 185.06 / 185 / 186 |
| TextBlock × 50 | 377.94 / 378 / 379 | 254.88 / 255 / 256 |
| Block Relation × 50 | 414.20 / 414 / 415 | 244.18 / 244 / 245 |
| Document binding × 50 | 510.62 / 511 / 512 | 355.80 / 356 / 358 |
| Claim × 100 with 300 role incidences | 392.63 / 392 / 397 | 259.85 / 260 / 265 |
| Added used bytes / mean per Claim / per incidence | 352,256 / 3,522.56 / 1,174.19 | 249,856 / 2,498.56 / 832.85 |
| New 16-TextBlock Document / per TextBlock inclusive | 159,744 / 9,984 | 118,784 / 7,424 |
| Used bytes at initial Save, X, Y, Z | 134,651,904 / 134,668,288 / 134,676,480 / 134,660,096 | 66,920,448 / 66,932,736 / 66,940,928 / 66,920,448 |
| Final main / free bytes / pre-checkpoint WAL | 134,729,728 / 69,632 / 201,912 | 66,990,080 / 69,632 / 168,952 |
| Create marked fixture once (ms) | 18,184.386 | 6,326.898 |
| First 30 | 2.370, 0.418, 0.423 **0.423** | 0.448, 0.297, 0.290 **0.297** |
| Last 10 | 37.388, 37.079, 38.984 **37.388** | 0.139, 0.125, 0.119 **0.125** |
| Reopen with fresh resolver | 16.718, 9.952, 13.604 **13.604** | 8.581, 7.994, 6.632 **7.994** |
| Save one replacement | 15.620, 6.411, 6.862 **6.862** | 5.453, 3.491, 4.096 **4.096** |
| Subject and integer ≥ 97, three Claims | 2.840, 0.739, 1.048 **1.048** | [2.007, 0.575, 0.884 **0.884**](evidence/inquiry.json) |

The 50.4% reduction includes shared infrastructure. Encoded means exclude projections. Of 2,663 bytes per mark, roughly 811 pay for qualified address lookup, 821 for the current rows including bodies, 589 for role access and 204 for ranges. The rest includes owner and classification access. The old separate node and body keys overwhelmed small encoded records. The historical 36.3 MB layout remains smaller but has different obligations.

Claim and Document deltas divide the change in used pages by batch counts. Each includes identities, shared tree growth, indexes and associated records. Incidence figures allocate the whole Claim across its three roles. The edit fixture adds 65,536 authored ASCII bytes plus structure and searchable text. Compression combines text and metadata, preventing exact physical separation. The separate equal-media check uses two three-byte Cabinet files outside these totals. Free pages remain reusable. File lengths exclude filesystem allocation rounding.

The candidate traversal warmed caches while checking all 25,000 results. The timed last page reuses its boundary. Economy II used offset 24,990. A fresh resolver still shares engine and OS caches. No general latency multiplier follows. The first candidate inquiry took 93.642, 83.037, 81.535 ms (median 83.037). [Its plan](evidence/context-before.txt) exposed full view materialisation. Only the inquiry was timed again on the corrected build with the same generated data.

## Glossary

[Cabinet](../../ontology/glossary.md#concept-cabinet) contains the store and media. WAL holds transaction pages until checkpoint. [Bounded work](../../ontology/glossary.md#term-bounded-work) here concerns prior result rows and unchanged Document constituents.
