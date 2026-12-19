# Anamnesis I · documentary validation and effort account

20 December 2026 Brisbane. Accepted source and original adopted-register pin `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85`. Exact attached commission SHA-256 `6945134f181cda2527cb8b619411b40a2a8459c7b028cc27a8c6b207fdd9bab2`. Local documentary-only review. This records structural source correspondence and the limits of actual independent inspection; it is not a new runtime qualification evidence record.

## Existing canonical validator output

Run from isolated repository root, using the existing scripts in check mode.

```text
$ python3 metamorphosis/semantica/generate_pilot.py --check
Generated registers agree with their sources
$ python3 metamorphosis/semantica/validate_pilot.py
148 concepts, 210 assertions, 306 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3171 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

Actual canonical files are the accepted baseline bytes. The candidate is outside the adopted manifest. The canonical validator therefore does not inspect provisional locations or assertions. It was not rerouted or extended to do so.

## Scoped candidate checks

A one-off Python standard-library check separately parses the candidate XML/SMP and TSVs and resolves typed IDs against the pinned adopted concept, assertion, anchor, scenario, evidence and MI registers. It checks each unique observation/scenario, exact inventory/exports against `git ls-tree -r -l <pin>`, and each declared correspondence against actual `git show REV:path` bytes. It recomputes `git rev-parse REV:path`, file fingerprint, inclusive one-based line-span fingerprint, matches every evidence locator and actual source marker, joins exact current locations to candidate IDs, checks the related authority and original witness references and confirms Algorithmica stages refer to matched evidence sites. Source file fingerprint uses the exact existing generator rule:

```python
annotation_line = re.compile(
    r'^[ \t]*(?:/\* <site [^\n]+/> \*/|-- <site [^\n]+/>)\r?\n', re.MULTILINE
)
source_bytes = git_show_of_pinned_path
file_sha = hashlib.sha256(annotation_line.sub('', source_bytes.decode()).encode()).hexdigest()
span_sha = hashlib.sha256(b''.join(source_bytes.splitlines(keepends=True)[first - 1:last])).hexdigest()
```

`git_show_of_pinned_path` denotes the original Git object's raw bytes. The same stripping rule supplies `sourceSha256` for historical reports or XML and `executableSourceSha256` for code. Symbol/decision labels are revision-relative and distinct from semantic IDs; for simple current identifiers the check verifies the literal occurs in the extent, with human inspection of decision spans and composite labels. Exact locator, declaration and hash agreement verifies addressability. It does not establish that an inferred semantic claim holds behaviourally. Candidate checks used the actual typed roles, and `existing locator` rows are cross-references to canonical sites with declared roles validated separately. No new grammar, runtime index or repository executable was introduced. Existing prior evidence is linked by actual existing evidence ID and recorded executable date/revision and original scope. A later report locator may live at a different evidence revision than the executable it describes; `witnesses.tsv` identifies the existing register revision A and retains the original recorded locator and actual executable pin.

Final scoped check output:

```text
PASS: 17 observation-only assertions and 17 discriminating scenarios; existing typed concept and related-assertion references resolve.
PASS: 253 unique correspondence rows, 118 evidence records (99 current sites, 19 historical records); 99 distinct revision/path pairs; Git blob, annotation-stripped file SHA-256 and exact span SHA-256 resolved. 81 existing typed anchor role rows verified; 90 simple current symbol literals verified.
PASS: 598 exact inventory paths; 42 foundational files mapped; 80 unique current mapped files. All 28 public exports and 1 private import resolve. Inventory depths {'inventory / family survey': 182, 'selected source': 37, 'detailed recovery': 42, 'inventory only unless cited': 262, 'selected dependency': 8, 'inventory / boundary survey': 27, 'inventory only': 40}.
PASS: 17 related-authority families, 23 existing execution witness links, all 7 misunderstanding maps with typed evidence references.
PASS: 10 AS-IS Algorithmica expressions, 45 stage annotations linked to current evidence and matching exact source paths.
PASS: all current XML/SMP parse; exact commission bytes; no changed path outside authorised Anamnesis directory.
```

Historic evidence consists of source observation and two reported historical comparisons with original raw comparison files. The candidate does not claim new execution at A or even that prior trials covered the later capability. Existing evidence register has original results including known failing controls and accepted scope, kept intact. Archived external Codex object `27dbf3825ee8226e8927342a038feeaef8e55208` unavailable in local Git; retained original-copy source and earlier independently qualified documentary witnesses identified in the [first review](independent-source-review.md). Conversation archive pending as recorded in [conversation-witnesses](conversation-witnesses.md).

## Independent source and candidate review

The independently tasked Codex reviewer inspected originals and authored [independent-source-review.md](independent-source-review.md) before seeing the candidate. They then audited original source cases, historical misunderstandings, and source evidence joins in [independent-candidate-review.md](independent-candidate-review.md), checking 143 correspondence rows for exact blobs and SHA-256 values without mismatch at that earlier inspection. They identified six material and three medium source-meaning corrections. [Correction disposition](review-disposition.md) traces each correction to the final artifacts. The later [focused correction check](independent-correction-check.md) reread the corrected source and additionally verified 35 added/changed/historical evidence IDs and all 118 join identities. Final wording refinements clarify the folder may throw a coded uncertain outcome after native installation and the caller owns reconciliation, and command dispatch rechecks final admission. The candidate author performed the final full scoped structural checks. Named Astra has not performed review; [request](astra-review-request.smp) awaits delivery by an established channel. No claim of named reviewer acceptance or formal approval.

## Work, economics and preservation

Initial repository-based effort spanned the evening of 19 December, with the first committed checkpoint at 23:45:33, probe/source review committed 23:49:16 and pause checkpoint 23:55:45 (all Brisbane time). Resumed 20 December at about 06:54; final recovery, review remediation, separate structural verification and documentary publication took on the order of tens of minutes in that active session. This is a checkpoint-based elapsed estimate, excluding the overnight pause and parallel independent review overlap, not a measured engineer-hour or productivity claim. No user Cabinet operations, production source edits, test runs, browser qualification, builds, dependency installation, migration, new persistent executable validation machinery, canonical regeneration or adoption. The earlier accepted canonical register and historical evidence are unchanged. A temporary local script parsed and validated the provisional documentary artifacts. Review output cost is proportional to the scoped inventory and source sites, not a new runtime path. No measured execution time improvement follows from archival recovery.

Examples of future reasoning supported by this recovery: a resident scalar projection need not survive an occurrence, a logical Property and segment have independently durable identities, source sealing precedes receiving publication on independent adoption, a revision and a saved-content token differ, cached character segmentation may be reused for identical source while viewed authority is revision-bound, and native byte success is independent of secondary derivative tracking and Knowledge commitments. These are precise source/meaning distinctions for future review rather than newly imposed algorithms. DW-012, DW-013, DW-037, DW-062 and DW-063 retain their prior scoped dispositions, with DW-038 fulfilled only as recorded. Further runtime inquiry would require the applicable commission and specific discriminating witness. Unavailable curated conversation and named review do not block the completed repository documentary package or separately commissioned promotion.

## Glossary

- [Source anchor](../../ontology/glossary.md#term-source-anchor) — Source decision address, independently traceable from a meaning ID.
- [Witness](../../ontology/glossary.md#term-witness) — Scoped observation or reported trial; check result has its actual source revision.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work checked against growth in unrelated state; historic counts retain their original units.
