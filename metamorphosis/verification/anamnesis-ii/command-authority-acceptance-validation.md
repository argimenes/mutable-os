# Anamnesis II · Q01 decision and command correspondence candidate validation

20 December 2026 Brisbane. Accepted main `e71d88d053e82d0ee362f1c5af3aa25c5e5890ac` (B), exact accepted documentary candidate `b4d2cc625f15b5eae99216d79cacf7f22ac679b3` (R), original Astra-read source `c0e8eed74a69c28c769ac3eac51bd01733cbb791` (A). At entry both published tips matched, review branch one ahead and zero behind B, clean isolated worktree. The 83 published remote heads were compared against locally available Git objects: only main and the command-authority review branch descend from B. The branches dated 19–20 December have no independent changes to the three scoped source files or derived locator file since their common base with B. Unrelated branches and worktrees retained. Exact supplied approval commission SHA-256 `45ac2221d41f8206be02f9fd9e8d085fcfaca9a12e32cd9cad94909cc288946a`.

## Actual structural checks

Baseline check at R before editing:

```text
$ python3 metamorphosis/semantica/generate_pilot.py --check
Generated registers agree with their sources
$ python3 metamorphosis/semantica/validate_pilot.py
148 concepts, 210 assertions, 335 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3203 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

Existing generator in generation mode, explicitly authorised only for affected location delta, followed by check-only and structural validation:

```text
$ python3 metamorphosis/semantica/generate_pilot.py
Updated locations.xml
$ python3 metamorphosis/semantica/generate_pilot.py --check
Generated registers agree with their sources
$ python3 metamorphosis/semantica/validate_pilot.py
148 concepts, 210 assertions, 338 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3206 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

## Exact byte and source correspondence checks

Used temporary standard-library verification and Git object reads. Original reviewed source bytes at A/B/R matched for all three targeted files before editing, and the original S02, C20 and C15 narrower spans verified. P01 historical S03 is independently pinned. All 83 original command-authority locators re-resolved against their exact original revision, inclusive source span, Git blob, marker-stripped source SHA-256 and narrower span SHA-256. All 28 prior accepted and reviewed directory files from R were compared byte-for-byte, including 23 original observation dispositions, 83 locator rows, Astra return digest `669ac615e93c564f0e619daedacbd8617e79c2def064e165e4ee6cc2069172e5`, earlier commission digest `cfb4559e1a069439b82c4980a2723009e0b4c00e5c03ac0f6c428d18b029c0be`, original absence note, prior three-packet records and prior historical test/evidence pins. No original witness or prior proposal table was altered.

Original ANAMNESIS-II-004 attachment (as identified by ANAMNESIS-II-006) was not attached in this delivery; directly opening its exact named Downloads path for digest/length returned operation not permitted. Sophia's separately reported digest `b00b6f68e8a2f8bd1e7a22deb867eb23c22f8c053cf0926ee38865354a1f0db2` and 17,032-byte status are retained as her report. Requested the attachment during ongoing work. Exact-byte receipt remained unavailable at this review, and no reconstructed commission was generated. The earlier review's original absence status is preserved. The authorised other source/decision work is independent of the missing original bytes.

| Edited source | A/B/R original blob | Candidate Git blob | Matching SHA-256 of complete non-marker bytes |
| --- | --- | --- | --- |
| `application/commands.mts` | `d2e97fb96d84974473c7c9d237edb8a4b1eb193e` | `28e9434287840fd5c53594e03c374429054b656c` | `bca632df3ee244368b3df15c2133c22e5f9aa4bd8842f80f0c0298523e90ba31` |
| `application/invocation.mts` | `b4f08b030f04e2a9fbafa4b17bf75e6d2e5bed0f` | `df9740fa2527adcecb5e521e400aea384fad6577` | `3abdb3e7e8af742ae9d11d2fd54ce175c1dae51626b46b09433aebf961f9dfd3` |
| `desktop/capabilities.mts` | `36add310f7ea42b831b44ade683f39138d023821` | `0075860d50964619533b94240b0dec9240742ed9` | `cfd9a1ca705b37679e9630e06646ea29bd1f13d7df899283027e6d882015ccd1` |

Actual results: all three complete non-marker byte sequences match A/B/R, following original decision lines map precisely to candidate non-marker positions, exact approved roles match existing adopted typed targets. Only new markers are `commands.withdraw-registration` adding `ContextMenuInvocationIdentity`, `invocation.capture-contextual-target` adding `ContextMenuInvocationIdentity`, and `service.deliver-guarded-result` adding `ServiceComposedEligibilityOutcomeIntegrity`, with the `contributes` role in each. Their annotation and following-line locators are respectively 321/322, 31/32 and 120/121. The earlier `service.guard-scoped-capability-invocation` point shifts 447/448 to 448/449; its roles and actual source decision remain identical. The held P01 actual gate moves from L413 to L414 because of preceding marker addition only; no marker or code/comment alteration at that gate. [Actual correspondence table](command-authority-acceptance-correspondences.tsv) retains precise old narrower span and candidate point records independently.

```text
PASS exactly three approved roles, P01 held; 335 earlier anchors retained, one prior later point shifts, two new file records and one changed record
PASS 28 prior reviewed directory files preserved exactly
PASS all 83 original command-authority locator hashes re-resolve separately
PASS adopted Semantica and prior evidence files except generated locations identical to accepted main
```

The only source modifications are these three marker lines and only `locations.xml` differs among canonical Semantica files. Old `P02` and `P03` CARDex anchors remain intact, with all original adopted definitions, relationships, assertions, scenarios, evidence, vocabulary, register manifest, misunderstanding and deferred entries byte-identical to B. No new P01 role, normative ID, source rewrite, revised grant type, roadmap edit or qualifier is introduced. The approved Q01 interpretation and separate proposed wording are recorded in independent review documentation; the proposal is not a revised adopted register. Prior historical tests and evidence controls remain pinned and separate. Source equivalence is byte-complete under the established marker convention; no new runtime changes or ordinary input/persistence work. Actual owner/caller legibility and previously traced guards and work units are preserved, with the new marker points located at withdrawal, contextual capture and guarded result delivery. No new function contract, behaviour, dependencies, runtime state, Cabinet access, performance claim or qualification. No test or benchmark execution. Git whitespace, source-scope and XML/artifact/glossary checks performed for scoped review delivery.

## Glossary

- [Source anchor](../../ontology/glossary.md#term-source-anchor) — independently identifiable decision with its following-line locator at the applicable revision.
- [Witness](../../ontology/glossary.md#term-witness) — source or reported evidence at a scoped revision and attribution.
- [Qualification](../../ontology/glossary.md#term-qualification) — evidence for an explicitly authorised contract at a named executable.
