# Anamnesis II · Bounded acceptance and marker candidate validation

20 December 2026 Brisbane. Accepted main `c0e8eed74a69c28c769ac3eac51bd01733cbb791`; accepted documentary review `40553761d9e682ff56013819053961693dbeced9`. The supplied [ANAMNESIS-II-003](acceptance-commission.smp) SHA-256 is `fb28b2e16c99f685693ca1f34ad7ba8de5e845a754a5dac80fd03f413285a6f6`. Entry remote tips resolved exactly; the review branch was two ahead, zero behind, with a clean independent worktree. The 82 published branch heads were checked against locally available Git objects: only main and the designated review branch descend from the accepted main pin, and the branches dated 19–20 December had no independent changes since their common main base to CARDex, the Chrysalis roadmap or the generated location file. Other branch histories and concurrent worktrees were left outside the candidate.

## Existing structural checks

Baseline, before editing (unchanged scripts):

```text
$ python3 metamorphosis/semantica/generate_pilot.py --check
Generated registers agree with their sources
$ python3 metamorphosis/semantica/validate_pilot.py
148 concepts, 210 assertions, 334 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3201 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

After P02/P03 marker-only annotation change, existing generation and structural checks returned:

```text
$ python3 metamorphosis/semantica/generate_pilot.py
Updated locations.xml
$ python3 metamorphosis/semantica/generate_pilot.py --check
Generated registers agree with their sources
$ python3 metamorphosis/semantica/validate_pilot.py
148 concepts, 210 assertions, 335 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3203 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

## Exact source and provenance checks

One-off standard-library checks independently compared Git-pinned A and reviewed source, original exact linked extents and the candidate's two annotations under `generate_pilot.py`'s existing whole-annotation-line stripping rule. All 12 original reviewed documents remain byte-identical. All 78 return locator records re-resolved to their original Git blob, marker-stripped file SHA-256 and exact inclusive span SHA-256. At original P and accepted A, all nine original paths have equal complete marker-stripped source; six exact, three marker-only. The separate independent comparison addendum in [acceptance](acceptance.md#approved-q01-and-q02-dispositions) names the files and preserves the Astra return unchanged. Recomputed the 11 probe span original/current hashes and the supplied witness/commission digests. No source drift at the reviewed marker targets.

| Verified CARDex identity | Accepted main / reviewed documentary candidate | Marker-only candidate |
| --- | --- | --- |
| Git blob | `7c22fede6aa7f0559d2380d14546f051eebcb88b` | `201d92bc3e12043322b10c2d9195390f2aee8e12` |
| Annotation-stripped executable source SHA-256 | `217ec280a5c2166eaf0acdb754070143e9f6183a495c07ee07b75da9e13a158c` | `217ec280a5c2166eaf0acdb754070143e9f6183a495c07ee07b75da9e13a158c` |
| Existing `cardex.inspect-current-record` | annotation L239, following L240, contributes VerticalArchitecturalRealisationTrace and VerticalAttributedCommitmentContinuity | same lines and contributions, with additional contributes RealignmentInstrumentScopedDelivery |
| Proposed render coverage anchor | original narrower evidence ANII.L38 and `renderPage` L313, no marker | `cardex.render-saved-source-coverage` annotation L313, following L314, contributes SavedEntityCorpusDiscovery |
| Prior later `cardex.offer-row-context` point | L486/L487 | L487/L488 |
| Prior later `cardex.observe-record` point | L598/L599 | L599/L600 |

Only one old marker gains an exact typed role and one new marker is added. The same original non-marker line positions resolve to both new/strengthened contributions. All 334 existing anchor IDs, earlier roles and existing relationships are preserved; one new anchor yields 335. Only the CARDex generated location file record differs and its two later prior coordinates shift by one. All other canonical Semantica files including assertions, entities, scenarios, relationships, evidence, register manifest, vocabulary, misunderstandings and deferred work compare byte-identically to A. `commands.mts` is byte-identical to A; P01 held. The original narrower span hashes and exact point positions are separately recorded in the [actual correspondence table](acceptance-correspondences.tsv). The accepted original P02/P03 definition scopes are checked against `assertions.xml` at A. The existing retrieval/coverage anchor remains, with separate partial visible coverage responsibility.

The check of source equivalence is byte-complete after stripping only recognised marker lines. No new executable work, state, dependencies, callbacks, indirection, I/O, allocations, typing path changes or runtime configuration are introduced. The human-legibility boundary is a source cross-reference to the real detail request and its visible coverage page. The earlier review's caller, admission, lifetime, refusal and economic accounts remain authoritative in their stated scope; no changed function signature or behaviour requires a new purpose-first algorithm or oracle. Structural checks and byte equivalence are evidence of the authorised marker delta, not new runtime qualification or new performance evidence. No tests, builds, benchmarks, database experiments, pilot execution or user Cabinet writes performed.

## Candidate scope and decision boundary

The only edited source and generated paths are `metamorphosis/chrysalis-i/mutable/cardex.mjs` and `metamorphosis/semantica/locations.xml`. The prospective [General Command Gateway roadmap record](../../specifications/chrysalis-i/roadmap.md#prospective-architectural-initiative--general-command-gateway) adds a labelled future proposal with its exact acceptance commission and historical capability scope. Supplementary records are confined to the established Anamnesis II directory; the original accepted directory tree is preserved. The supplied witness and acceptance commission bytes, proposed roles, actual generated locators, roadmap link and new Semanticate return are checked structurally and against their actual typed references and artifact paths. Git whitespace and scoped tree comparison are performed before review delivery. Canonical adopted definitions and evidence remain unchanged. The exact pushed commit is identified in the delivery message; final Human Approval III is requested for this candidate before any merger into main.

## Glossary

- [Source anchor](../../ontology/glossary.md#term-source-anchor) — addressable source decision at a generated following-line locator.
- [Witness](../../ontology/glossary.md#term-witness) — scoped evidence at actual revision and attribution.
- [Qualification](../../ontology/glossary.md#term-qualification) — evidence for an explicitly authorised behaviour at an executable.
