# Media Census · 9 December 2026

The inventory contains 5,141 recognised historical Document and nested-resource paths, representing 4,899 distinct file digests. The executable converter admitted 544 paths. It returned protected inspection for 4,597. These totals count individual on-disk copies, including fixtures. Estimates of unique scholarly works would require provenance beyond byte equality. [File inventory, gzip JSON Lines](census/files.jsonl.gz) · [Admission result per path](census/admission.jsonl.gz) · [Provider and feature matrix](census/compatibility.md)

| Collection | Paths checked | Editable on cold admission | Protected original |
|---|---:|---:|---:|
| Michelangelo letters, direct imported files | 236 | 50 | 186 |
| Luca Landucci diary, direct imported files | 2,026 | 489 | 1,537 |
| Other available paths, including older copies, layouts and fixtures | 2,879 | 5 | 2,874 |

## What was inventoried

The walker examined the repository working tree, including ignored research fixtures, all of the adjacent `codex-data` collection, `speedy-ts/data`, `speedy-ts/uploads` and `mutable-renaissance/data`. This captures earlier source DTOs, workspaces, historical uploads, audio, backgrounds, graph exports and the Phext archive. It includes the two irregular JSON filenames `workspaces/test9` and `data/blur,json`. Each supplied root was accessible. The named extensions and exclusions are explicit in the scanner. Archives were catalogued as files. It skips symbolic links, generated build/dependency directories, private Mutable system directories and its own output. Network resources, unselected local directories and archive contents were outside the examined population. [Scanner](../../chrysalis-i/media/census.py) · [Counts by directory, extension and diagnostic](census/summary.json)

There were 12,257 candidate files including companion material. Of the recognised resources, 2,637 use the portable v1 format and 2,504 use earlier nested DTO shapes with no declared format version. Of the portable files, 2,634 declare the historical authored-value codec. Three omit the encoding. The corpus also includes three Scroll Spaces, two at schema version 2 and one at 5. Their placement/state contracts need a Scroll consumer. Two `format:mutable-document` search projections lack the native envelope. Their rows and the non-Document JSON, XML, PDFs, media and archives remain visible in the inventory. No knowledge database or network target was queried. [Statistics](census/statistics.json) · [Executable admission verdicts](census/admission-summary.json)

Each recognised row records the root, owner, Block IDs, ordered edges, Property IDs and source-array ranks, semantic targets, style and Block Property values, per-Block scalar lengths, asset candidates, depths, overlap and scalar workload counts. For historical flat ranges, each Property-order record carries source endpoints and both point flags. The overlap sweep uses inclusive endpoints and excludes explicit points. For mixed inline content the census charges one logical unit for an object. Text units of unqualified earlier DTO families remain a measurement convention pending a decoder for each family. Parse and shape warnings survive alongside their source path.

There were 19 parse/shape failures while reading candidate files and 2,755 recognised rows with inventory warnings. The latter include 2,745 paths with repeated Property identities and ten with missing or repeated Block identity as their first warning. Source-local reuse and copied evidence require separate investigation before treating repeated IDs as erroneous. There are 549 Property occurrences without an ID. The scanner retains them without inventing a replacement. Counts include JSON-with-comments configuration and historical multi-record benchmark logs that a strict JSON reader cannot parse. [Full diagnostics](census/summary.json)

## Provider priorities

The matrix covers 55 Block types, 50 Block Property types, 107 Standoff types, 17 structural relationship forms, two inline kinds, four asset classes and eight observed wire features. Each row supplies a count, example, conditional compatibility classification and priority. No corpus observation alone established the need for an SDK or authoritative contract revision. The resolver capture required specifically by Adoption is documented separately. [Complete matrix](census/compatibility.md) · [Host findings](report.md)

| Priority | Observed demand | Consequence for I-B or I-C |
|---|---|---|
| 1. Protect definition ownership, ranges and values | 67 authored linked-annotation fields, 771 explicit scalar points, 1,737 reserved value tags, 32 image inline atoms, plus local and external placements | Establish multi-segment, shared-definition and value-codec oracles before editing these shapes. Preserve source bytes while blocked. |
| 2. Recover whole-Block Properties and common styling | Whole-Block Properties account for the first refusal on 1,343 paths. The inventory includes 2,539 page Properties, 836 right-alignment Properties and 671 left-alignment Properties. | Qualify precedence and inheritance on representative pages. Add alignment, typography and pagination incrementally. |
| 3. Recover scholarly semantics | 73,856 entity-reference occurrences, 4,888 time references and 3,975 manuscript lines across source copies and fixtures. Unhandled TEI dates and trait references each block over 100 paths. | Preserve stable targets and expose their meaning through separately briefed instruments. Prioritise manuscript lines, hyphens and superscripts for diary reading. |
| 4. Qualify layouts and external assets | 420 containers, 397 grid cells and 347 image Blocks across multiple wire shapes. There are 280 relative locator occurrences, 102 present beside their source and 178 absent there. Another 274 are remote, 145 absolute or other schemes and 27 embedded. | A selected local image with a qualified locator can transfer now. Add layout/asset providers from actual packets before converting composites. A missing sibling may be recoverable through historical application-specific resolution. |

## Additional witnesses

| Witness | Requirement exposed | Current disposition |
|---|---|---|
| [9 November 1494, Landucci](specimens/outliers/long-text/report.json) | A 4,879-scalar scholarly Block | Protected at the lexeme provider. |
| [Siena](specimens/outliers/overlap/report.json) | Peak 56 overlapping intervals | Earlier nested wire remains protected. |
| [Image right/left](specimens/outliers/layout/report.json) | Depth 16 with six asset candidates | Nested ownership and visual alignment require mapping. |
| [Key People and Places in Michelangelo’s Life](specimens/outliers/assets/report.json) | 2,239,720 bytes, nested composition and 48 locator occurrences | The first refusal concerns tagged authored values. The report also inventories dependencies. |
| [Synthetic long control](specimens/outliers/synthetic-long/report.json) | 100,000-unit Block in an existing benchmark | Protected root metadata. This measures an engineering workload. |

Each packet includes its actual source and digest, the first executable refusal, missing relative references and occurrence counts. No outlier in this table produced an editable native file. Both principal witnesses have the separate browser and semantic round-trip evidence. [Qualification](qualification.md)

## Regeneration

From the repository root with the same adjacent collections available, run the following. The scanner measures current files. Changed source bytes require a fresh census before running admission. A file-level classification measures cold interpretation, while Adoption also verifies declared dependencies and destination availability.

```sh
out=metamorphosis/verification/emergence-ia/census
tools=metamorphosis/chrysalis-i/qualification/emergence-ia
python3 metamorphosis/chrysalis-i/media/census.py "$out" . ../codex-data ../speedy-ts/data ../speedy-ts/uploads ../mutable-renaissance/data
node --experimental-strip-types "$tools/probe-corpus.mjs"
python3 "$tools/summarise-census.py"
```

## Glossary

- [Block](../../ontology/glossary.md#concept-block) — one identifiable source definition or nested historical node.
- [Segment](../../ontology/glossary.md#term-segment) — one identified annotation extent in a native Document.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — measured work as unrelated content grows.
