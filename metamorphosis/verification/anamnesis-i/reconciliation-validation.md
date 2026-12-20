# Anamnesis I · reconciliation documentary checks

20 December 2026 Brisbane. Original accepted source A `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85`, documentary evidence `13cdf610caa16a5ea8a1a47f298bf94457b0ba6f`, documentary return R `06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9`, acceptance `a7467cb3526d0fb3044a85f346b32ec60879eb7c`. Local and remote branch heads matched the acceptance pin at entry. Astra report SHA-256 `b9786405f4b18a8ff961dc68ec8289b2860369b62477e802b4e56654ad90419b` matches the supplied file exactly. The Architect's direct reply is recorded in [Semanticate](mi-006-clarification.smp) as given. Current read-only proposed correspondence targets are existing canonical entities/assertions and site roles.

## Actual check output

The existing canonical checks ran in check mode against the review branch, with the authorised MI-006 commentary maintenance and no source/generator/derived register changes.

```text
Generated registers agree with their sources
148 concepts, 210 assertions, 306 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3171 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

The prior provisional documentary validation was rerun after A1 wording clarification. The only evidence record modification is `ANI.Site061`'s observed wording (metadata, source span and SHA-256 remain identical). The observation-only assertion `ANI.StandoffIdentity` adds the Human Architect's interpretation to its scope limit; modalities and stable IDs stay as before. Original evidence and accepted documentary return remain pinned. Candidate check output:

```text
PASS: 17 observation-only assertions and 17 discriminating scenarios; existing typed concept and related-assertion references resolve.
PASS: 253 unique correspondence rows, 118 evidence records (99 current sites, 19 historical records); 99 distinct revision/path pairs; Git blob, annotation-stripped file SHA-256 and exact span SHA-256 resolved. 81 existing typed anchor role rows verified; 90 simple current symbol literals verified.
PASS: 598 exact inventory paths; 42 foundational files mapped; 80 unique current mapped files. All 28 public exports and 1 private import resolve. Inventory depths {'inventory / family survey': 182, 'selected source': 37, 'detailed recovery': 42, 'inventory only unless cited': 262, 'selected dependency': 8, 'inventory / boundary survey': 27, 'inventory only': 40}.
PASS: 17 related-authority families, 23 existing execution witness links, all 7 misunderstanding maps with typed evidence references.
PASS: 10 AS-IS Algorithmica expressions, 45 stage annotations linked to current evidence and matching exact source paths.
PASS: all current XML/SMP parse; exact commission bytes; only Anamnesis documentary paths and specifically authorised MI-006 register commentary changed.
```

A separate local one-off standard-library check verified the actual candidate delta, exact user-supplied report and newly narrower source spans using the existing source fingerprint rule. It resolves each proposal's candidate evidence, existing target and site role, verifies subspan containment in the candidate evidence, and recomputes actual A source blob, annotation-stripped SHA-256 and exact narrower span SHA-256. It checks that no source marker already links to that same target within the proposed span. No persistent new tooling or grammar introduced.

```text
PASS: exact supplied Astra report bytes; all original 118 evidence IDs and metadata/locators unchanged, including Site061; only Site061 observed text changed; original 253 correspondence rows byte-identical.
PASS: 31 unique proposed partial source correspondences across all 17 families, 27 distinct A source files, exact parent containment, Git blob, file hash, narrower span hash and existing typed roles/targets. No same-target marker in proposed span.
PASS: Astra report sample resolves to 38 original evidence IDs across 25 revision/path pairs; independent report preserved under its actual attribution.
PASS: exact human reply and MI-006 review-linked potential misunderstanding disposition; confirmed Q1 and separate Q2.
PASS: acceptance record byte-identical; only Anamnesis documentary paths and specifically authorised MI-006 register commentary changed.
PASS: all existing entries, provenance, belief, correction, taxonomy and original sources preserved; related commentary and three source links added only to MI-006.
```

All relevant local Markdown file/glossary links resolved. The supplied Astra report has its original trailing blank line, intentionally preserved byte-for-byte; the whitespace check on the remaining documentary changes passes. The original named Astra report states its own 38-site/25-revision-path audit and sampled source/meaning review, which was not relabelled as a new independent Codex check. The new 31 proposed source correspondences are structurally verified and partially supported by source reading; they still require explicit mapping disposition before any canonical anchor/relationship change. A valid address alone cannot establish semantic fidelity. Neither the new register commentary nor the proposal adds a requirement or a runtime interpretation of Segment ordinal; Q1 is a recorded Human Architect clarification, current compatibility preserved. No runtime tests, product changes, source marker changes, dependency installs, generated-register edits or canonical obligation adoption were performed. Main and earlier evidence remain intact. The only register maintenance is the direct requested MI-006 commentary and source links on the review branch, preserving original belief and correction.

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — Source or trial observation with exact scope.
- [Source anchor](../../ontology/glossary.md#term-source-anchor) — Addressable source decision site.
- [Register of Misunderstandings](../../ontology/glossary.md#term-register-of-misunderstandings) — Existing belief/correction record with evidence and provenance.
