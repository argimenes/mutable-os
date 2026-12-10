# TEI dates in the historical reading corpus

The date-only delivery at `bda93f65` admitted 301 additional paths from the fixed I-B inventory. It raised the editable count from 1,416 to 1,717 across 5,141 paths, with zero regressions. Of 337 paths previously refused first on dates, 26 next exposed a Trait reference, six a meta-relation and four another unsupported type. The independent source audit found **739 annotation occurrences across 709 paths and 385 distinct Property IDs**. A date can recur across versions of the same source. [Date-only admission pass](evidence/date/qualification.tap) · [Source-only inventory](evidence/date-source.json)

## What the sources say

The original provider decorates a passage with the class `tei-core-date`, labels it “date”, and lets a scholar enter the `when` attribute in a free-text prompt. The standalone renderer emits a span identified by the source type. Neither operation interprets a calendar or mandates an exact instant. On 19 May 1478, the eight covered scalars spell “19th May”. A TEI date with no authored `when` and a separate Time reference cover the same eight scalars. Recovering the Time reference alone would lose an independent annotation. [Original date provider](../../../src/library/original/tags/tei.js) · [Original renderer](../../../src/library/original/modules/speedy/renderer.js) · [Archived source](specimens/date/overlap.ink)

| Inventory population | Paths | Source bytes | Date marks | Recorded values |
|---|---:|---:|---:|---|
| Portable Documents | 344 | 2,611,399 | 354 | 352 null, two empty strings |
| Earlier nested Documents | 365 | 1,446,645 | 385 | 370 null, 15 empty strings |

I traversed portable definition tables and the earlier format's nested child and relationship-owned Blocks. I counted date records on those Blocks, excluding historical snapshots embedded inside unrelated authored data. Each per-path total agreed with the I-A census. All 709 complete source images had distinct SHA-256 digests. The 365 nested paths retain their existing format refusal. [Independent inventory procedure](../../chrysalis-i/qualification/emergence-ic1/date-source-audit.py) · [Historical inventory](../emergence-ia/census/files.jsonl.gz)

Of the 354 portable annotations, 178 had an empty attribute list, 161 had a single day-shaped `when`, three a year, and three a year and month. Two carried object metadata containing `offsetY` and two carried an extra numeric field before `when`. Five further records each contributed one distinct form: an empty `when`, a mixed slash, an all-slash spelling, a trailing bracket and a local clock with a UTC offset. The nested population additionally supplied one date with hours and minutes. All inspected date extents were ranges. The sources establish variation in written precision and editorial form. The audit found no explicit calendar, season, uncertainty qualifier or multi-date interval in the date attributes. The text of a passage may convey more than its annotation records. [Population breakdown and examples](evidence/date-source.json)

## What survived native editing and persistence

| Archived original | Independent check |
|---|---|
| [19 May 1478](specimens/date/overlap.ink) | The date and Time Properties retain separate stable IDs, values, and segments around “19th May”. An absent temporal qualification stays absent. |
| [18 June 1497](specimens/date/month.ink) | “18th June” retains `1497-06-18`. The separate “November of 1496” passage retains exactly `1496-11`. |
| [Footnote on 9 November 1497](specimens/date/year.ink) | The years 1421 and 1497 retain their four-character payloads and distinct extents. |
| [3 November 1497](specimens/date/clock.ink) | “14 in the morning (10 a.m.)” retains `1497-10-29 10:00:00 UTC+1` verbatim. A reader reports its undetermined precision and the two day-shaped dates in the same Document remain interpretable. |
| [8 December 1495](specimens/date/bracket.ink) | The original closing bracket in `1495-12-08]` survives. A cold native inspection reports the same Property-specific advisory as the source conversion. |
| [3 December 1495](specimens/date/numbered.ink) | The attribute list retains its original item `0\|when\|1495-12-03`. The reader reports its unrecognised structure. |

Six complete sources were adopted and explicitly saved through a real Cabinet. A new host reopened them. The independent comparison matched all ten date IDs, source metadata, anchor owners, selected words and ranges. The reader distinguishes supplied day, month and year precision. The native representation preserves the date mark even where only faithful carriage and a diagnostic can be claimed. No general calendrical inference or dedicated date-creation workflow was qualified. [Per-Property comparisons and digests](evidence/date-fidelity.json) · [Comparison driver](../../chrysalis-i/qualification/emergence-ic1/date-fidelity.mjs)

The boundary test inserted a supplementary Unicode scalar before the first date, text at the closing boundary and a hyphen inside the marked words. Only the interior insertion expanded the annotation. Undo and Redo restored the corresponding words and extents for both overlapping Properties. The file stayed at its previous checkpoint during typing. After explicit Save, the source Property IDs and Segment IDs survived in the native bytes. The new load resolved its own runtime IDs and the same anchored words while all source bytes remained intact. [Date tests](../../chrysalis-i/test/tei-date-fidelity.test.mjs) · [Corrected run](evidence/date-after.tap)

## Independent review and adverse controls

My initial positive cases failed on the pre-date implementation. The stored year, month, clock expression, bracket and boundary tests exercise real source rows. A subsequent probe found the first translation classified an unfamiliar nonempty value field such as `circa 1490?` as unqualified without a diagnostic. Its first cold native inspection also dropped the warning on the historical bracket, and its conversion report still listed the new type as unrendered. I returned these findings for correction. At `6d2fe32b3438d46b4605b360dc9d1c3cfc3d8ceb`, the unknown payload is preserved and diagnosed, native cold inspection identifies the same Property, and the ordinary media and edition registries both provide decoration. All five focused tests passed. Three isolated loader substitutions confirmed the tests distinguish an invented day of precision, a discarded closing bracket and a left-boundary insertion absorbed into the annotation. [Initial failures](evidence/date-before.tap) · [Value-field counterexample](evidence/date-value-before.tap) · [Adverse results](evidence/date-defects.json) · [Isolation driver](../../chrysalis-i/qualification/emergence-ic1/date-defects.mjs)

For a reproducible source reading I ranked the 18 top-level named functions in the date reader, vocabulary, converter, media providers and ink-strokes modules at the reviewed revision by SHA-256 of `I-C1A:` followed by repository-relative path, a colon and function name. The lowest digest was `000ccbd721ee819c2a7249403ed09ae73bb1822c12011bfe5f90a70b22e8360a`, selecting `readTeiDate`. Its one-header signature and contract predict a detached interpretation with no mutation or underlying query. Inspection confirmed the reader looks only at that header, retains lexical strings and checks valid month and day shapes without choosing a calendar. The first useful debugging breakpoints are the unknown-value test, attribute-shape test and interpretation note attached to the specific Property during cold admission. [Date reader](../../chrysalis-i/media/tei-date.mjs) · [Conversion boundary](../../chrysalis-i/media/convert.mjs)

The presentation uses the existing registered drawing contract and retained occurrence-local fragment geometry. A stand-alone view supplies ordinary keyed paths. An edition passes its own emphasis provider and subscribes through the existing drawing lifetime. The brown ink is a current theme choice. The historical sources establish a labelled textual decoration but do not establish that pigment. I found no need for date-specific foundations, geometry, registration authority or an editor mode. A calibrated V8 counter recorded zero date interpreter entries and zero storage operations for sixteen committed scalar insertions outside one and then 64 nearby date ranges. The explicit reader control registered one invocation at each size. This measures headless semantic work. It does not measure browser paint or human-perceived latency. [Presentation](../../chrysalis-i/media/ink-strokes.mjs) · [Measured work](evidence/date-work.json) · [Probe](../../chrysalis-i/qualification/emergence-ic1/date-work.mjs)

Reviewed and signed by Codex, independent I-C1A engineering reviewer. I recommend the scoped date delivery for architectural review.

## Glossary

- [Property](../../ontology/glossary.md#term-property) is an authored annotation with its own identity and metadata.
- [Segment](../../ontology/glossary.md#term-segment) is an anchored extent of a Property in one Block.
- [Text gap](../../ontology/glossary.md#term-text-gap) is a boundary between Unicode scalars. Historical ranges use inclusive character indices and native extents use half-open gaps.
- [Occurrence](../../ontology/glossary.md#term-occurrence) is an independently mounted presentation of the Document.
