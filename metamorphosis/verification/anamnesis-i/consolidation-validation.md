# Anamnesis I · bounded consolidation validation

20 December 2026 Brisbane. Accepted source `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85` and reviewed reconciliation `0473cdb5b46f44420fb185a962b62054235fa599`. Exact supplied commission SHA-256 `d424cfd6e201f524610e8e4992a76d30a10add2fa310be83441ab89a2e696d53`. Verify local and remote heads before editing; root accepted main and all 27 reviewed source files were verified byte-for-byte against A. All eight pinned artifacts resolve. Current candidate makes the 31 reviewed correspondences with RC16/RC21 corrected, the one authorised deferred entry, and bounded documentary disposition. No new executable logic, source comment overhaul, additional normative assertion, production or runtime qualification.

## Actual structural checks

Used existing `generate_pilot.py` in generation mode as explicitly authorised, then its check mode and the existing validator. Actual output:

```text
Updated locations.xml
Generated registers agree with their sources
148 concepts, 210 assertions, 334 anchors, 246 scenarios, 246 canonical edges, 255 evidence records; 3201 references checked.
PASS: XML inventory, typed references, canonical edge uniqueness, site locators and source fingerprints.
This check does not validate architectural behaviour, complete coverage or evidence truth.
```

The accepted baseline count was 306 anchors and 3171 checked references. The 28 newly emitted anchors and 2 stronger existing roles add 30 checked relationships. The 1 reused anchor is identical. The only generated artifact changed is `locations.xml`: 19 new file records, 7 existing file records changed, 5 pre-existing anchor coordinates shifted by the insertion of earlier marker lines; 104 → 123 location file records. The 306 previous anchor IDs and all their established attribute relationships survive. Two existing anchor attributes gain a separately approved `checks` role; none removed. The external existing RC29 marker and source file remain byte-identical.

## Exact bounded correspondence checks

A one-off standard-library documentary check loaded the prior accepted proposal table at R and actual 31 disposition rows, verified the correction override of RC16 and RC21 precisely, and checked every target and role against existing vocabulary/entities/assertions. For each row, it read the pinned A source bytes, verified the original Git blob, annotation-stripped source SHA-256 and exact inclusive narrower span SHA-256; confirmed actual following source line is within that original span and matches the same original non-marker source-line position even where text repeats; resolved actual source marker ID with the correct role/target and actual generated locator line; and verified the current file's realisation blob and existing fingerprint. For strengthening, it checked all original marker attributes survived and only the approved role was added. For reuse, it checked the original marker and source file byte-identical. Original and current marker maps and typed target/role declarations were compared, no missing original anchors. The current locator file uses paths relative to `metamorphosis/`, including `../src` for the existing external SQLite marker; the initial one-off validation harness's path comparison was corrected to use that actual convention, with no source or locator correction needed.

The core comparison uses the existing annotation-line stripping rule from `generate_pilot.py`; all changed source files have exactly identical remaining bytes, independently checked against A. Actual scoped output:

```text
PASS: all 31 approved correspondence IDs and exact target/role/line resolved; {'new': 28, 'strengthen': 2, 'reuse': 1}; 26 annotated source files match A byte-for-byte with established marker stripping; reused RC29 source byte-identical.
PASS: all 306 existing anchor IDs preserved; exactly 28 new anchors, 2 strengthened role attributes and 1 reused relation; 334 generated anchors.
PASS: exact original proposal and commission; adopted assertions, scenarios, entities, relationships, evidence, manifest and vocabulary byte-identical to A. MI-006 byte-identical to reviewed reconciliation; single DW-064 entry added. No other changed path.
```

These checks verify exact source correspondence, approved identity and typed role, preservation of existing source authority and marker-only difference. They are not execution of the product or general semantic fidelity. Existing reported execution remains at its tested pins. No runtime timing claim or new qualification outcome is asserted. The original reviewed proposal, 253 original standoff correspondence rows, 118 candidate evidence locations, original Astra report, independent Codex reviews, human MI-006 clarification and acceptance remain separately pinned and unaltered; `consolidation-correspondences.tsv` records current actual point locators and the original spans independently, rather than remapping old historical evidence to these new comment-shifted source locations.

The one new Deferred Work Register entry is DW-064. Compared register contents against the reviewed pin to verify exactly one new row. No other deferred record changed; the prior MI-006 amendment remains byte-identical. Known neighbouring deferred IDs DW-059–063 were verified on current related remote refs to retain future identity uniqueness. Other branch histories/active work are untouched. The approved pilot direction is a documentary addition; no pilot executed. The recommended Anamnesis II handoff is limited to proposed next scope. User-facing ordinary terminology in new documentation distinguishes Block-owned Property and Placement-owned Property without renaming executable identifiers. No separate proof of adequate Flint failure-recovery UI or safer recovery is claimed.

## Glossary

- [Source anchor](../../ontology/glossary.md#term-source-anchor) — Addressable source decision, generated following-line locator.
- [Witness](../../ontology/glossary.md#term-witness) — Evidence pinned to its actual source and scope.
