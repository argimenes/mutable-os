# Trait references in historical Documents

A historical Trait mark points to an identified attribution. The Document owns the Property ID, passage extent, target spelling and editorial metadata. The Knowledge graph owns the Claim that says who attributes what characteristic to whom. Distinct attributions may use the same words and classify their subjects by the same characteristic. Looking up a display label cannot recover that identity. [Accepted knowledge ontology](../../ontology/semantic-knowledge.md) · [Historical authoring trace](../../archaeology/academic-admin-slices.md)

## What the source establishes

The original picker stores its selected GUID in the text Property. Its form separates the subject Agent, attributing Agent, characteristic Concept and optional Time. The server saves those links from the Claim and returns the Claim GUID. The inspected graph independently confirms the target family for this corpus. Among 983 distinct referenced GUIDs, all 983 identify undeleted Claim rows with Role `Trait`. None identifies an Agent or Concept. The contemporary Cardex query likewise counts distinct participating Claims with typename `Trait`. These two schemas select the attribution in different fields. [Text picker](../../../src/library/original/tags/semantic.js) · [Trait form](../../../src/library/original/parts/trait-add.js) · [Claim writer](../../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/ClaimController.cs) · [Cardex query](../../../src/knowledge-sqlite/cardex-query.mjs) · [Independent graph comparison](evidence/trait-inventory.json)

The earlier `trait` browser tag drew a translucent gray underline. The later `codex/trait-reference` registration in the editor for the imported vocabulary drew a blue underline. Its double-click handler displayed the stored target. An underline carried presentation. A resolver still needed the target identity to read an attribution. [Earlier tag](../../../src/library/original/tags/semantic.js) · [Imported vocabulary](../../../src/blocks/standoff-editor-block.ts) · [Later style registry](../../../src/rendering/standoff-styles.ts)

| Historical measure | Result |
|---|---:|
| Portable files containing Traits | 282 paths, 867 occurrences |
| Nested predecessor files containing Traits | 328 paths, 1,369 occurrences |
| Distinct byte digests across these 610 paths | 608 |
| Distinct authored Property IDs across historical copies | 1,249 |
| Distinct target IDs across all occurrences | 983 |
| Display labels shared by multiple referenced Traits | 139 |

All 2,236 occurrences carried lowercase, non-nil, hyphenated GUID strings. None declared a point. Metadata was an empty list 1,866 times and an empty object 205 times. The other 165 records held an `offsetY` value of 0, 2 or 4. The total includes nested predecessor formats. The I-C1 portable converter can use the portable subset only. Run `python3 metamorphosis/verification/emergence-ic1/compare_traits.py` at the repository root to verify every affected source against the frozen digest and join its targets against the three independent graph files. [Audit](compare_traits.py) · [Inventory and graph digests](evidence/trait-inventory.json)

At I-B, all 282 portable Trait paths were protected and Trait was the first refusal on 203. Date recovery exposed another 26 first-Trait refusals. With both providers installed, 191 of these 282 paths became editable. Of the remaining 91, the first refusal was a meta-relation reference on 49, nested Text Block children on 15 and a Standoff font-size descriptor on nine. The other protected paths have additional unsupported meanings or structures. [I-B run](evidence/baseline/admission.jsonl.gz) · [After dates](evidence/date/admission.jsonl.gz) · [After Traits](evidence/combined/admission.jsonl.gz)

## Archival specimen and qualification

The retained specimen is the complete 1503/09/04 Landucci footnote 3. The archived path was `vaults/imported/documents/luca-landucci_diary/1503-09-04-footnote-3-[685b49af].ink`. Its SHA-256 digest is `bdda70b72a6985aa4384d65163f598917027e8db94bb873f95ed413296edcdaa`. Four Entity references appear alongside these two attributions. The source makes “Milanese” and “cardinal” separate identified attributions about Giovanni Antonio Sangiorgio. The denoted Claim rows have those same names. [Complete immutable specimen](specimens/trait-landucci-footnote.ink) · [Historical Claim rows](../../../data/graph/nodes/claims.json)

| Source Property | Target Claim | Inclusive source scalars | Passage |
|---|---|---:|---|
| `dcfd54bd-4b21-4d5e-bebd-2937aaa81694` | `c9024345-37db-425e-afd6-8c5f6af060dc` | 31–38 | Milanese |
| `7a7d828e-7890-4df6-ad28-a203eefed540` | `79120191-ed02-4504-8dae-034d3a13ee39` | 70–77 | cardinal |

The graph gives the two Claim nodes the same subject, “Cardinal di San Giorgio”, and the same attributing participant, “Translator of Michelangelo's letters”. Each Claim separately links to a characteristic Concept whose name happens to match the passage. For “cardinal”, the Concept GUID is `44f2cd43-a99f-4fc3-8cfb-78e6939d7f10`, distinct from the authored Claim target. Substituting the Concept would lose the connection to who made the attribution and the Claim's temporal qualification. [Participant edges](../../../data/graph/edges/acted_in_claim.json) · [Classification edges](../../../data/graph/edges/type_of_claim.json) · [Time edges](../../../data/graph/edges/claim_at_time.json)

The public-package tests compare source ranks, typed targets, metadata, scalar boundaries and passages. A deliberately varied copy overlaps independent Traits with an Entity. It retains two attributed labels, verifies outside and inside edits, Undo and Redo, rejection of a malformed live update, manual Save and cold reopen without supplying any Knowledge reader. The untouched specimen and the controlled variation have separate evidential roles. A second witness drives the complete archival specimen through Cabinet Adoption, manual Save, a new host, and a separately supplied reader of the archived Claim table. [Public tests](../../chrysalis-i/test/emergence-trait.test.mjs) · [Cabinet comparison driver](../../chrysalis-i/qualification/emergence-ic1/trait-fidelity.mjs)

The resolution control uses real “painter” Claim rows `32b47f17-a68b-4a7e-88d4-2cecaf7aa193` and `cf7b2b01-b368-43d6-8e48-9cb1761ae02c`. An Agent named “painter” has ID `0589e0df-49ee-44c8-84e5-db6c6052e11a`. Only an exact target and expected Claim subtype may resolve. Further controls supply the wrong ID, the wrong family, a miss and a throwing reader. The supplied session Knowledge fixture contains 20 Claim rows and zero with the Trait type. A Document can carry its identified references through that absence, and an independent reader may later interpret them on request. [Claim export](../../../data/graph/nodes/claims.json) · [Agent export](../../../data/graph/nodes/agents.json) · [Bundled Knowledge sample](../../chrysalis-i/mutable/knowledge-fixture.json)

The pre-translation test revision is `2bd965b0c536d4ebd8b9d36bdc54be7f42d02b1d`. The observed implementation was unchanged from the accepted I-B source for the relevant modules. All four cases failed. The converter protected the real specimen and the public provider package lacked a Trait inspection operation. [Baseline run](evidence/trait-baseline.tap)

## Independent findings

The first Trait candidate at `6d2fe32b` admitted the all-zero `Guid.Empty` sentinel as a possible target. No archived Trait has that value. The correction in `bf2fac2a` rejects it before admission and at inspection. The .NET convention uses it for absence, so treating it as a resolvable attribution would fabricate a referent. The added control injects that payload into the real footnote and requires protected inspection. [First-candidate counterexample](evidence/trait-empty-target-before.tap)

The source-to-native oracle also rejected two deliberate defects in disposable loaders. One substituted the same-name characteristic Concept for the historical “cardinal” Claim. Its Property, range, style and passage all remained valid. The second accepted an Entity at the correct identifier in the Trait reader. The suite distinguished both from legitimate unresolved or unavailable reads. [Controlled substitutions](../../chrysalis-i/qualification/emergence-ic1/trait-defects.mjs) · [Observed discriminating failures](evidence/trait-defects.json)

The Cabinet comparison reopened the adopted file in a new host and observed the original Property IDs, exact target GUIDs, Block-relative half-open scalar gaps, passages and editorial metadata. Both records were available through the independent graph reader. With the reader absent, both attributions remained intact. The source digest was identical before and after Adoption and Save. [Full cold comparison](evidence/trait-fidelity.json)

The initial archive reader could permanently cache a decoded but malformed response. A first load of JSON `null` followed by a healthy catalogue still reported unavailable on retry. The final reader validates and detaches the complete index before caching it. Two concurrent requests share a load. A failed load may be retried. A valid null label identifies a real but unlabelled attribution. The public test exercises parseable errors, network rejection and recovery. The confirmed production commit is `2e3d7a5eeb762a0134726407cbef315b69d6e813`. All six scenarios passed on Darwin arm64, Node 22.12.0, at that revision. [Counterexample](evidence/trait-archive-before.tap) · [Corrected public tests](evidence/trait-after.tap) · [Archive reader](../../chrysalis-i/media/archive-traits.mjs)

In Chrome 158.0.8127.108, two occurrence-owned dialogs received different answers for the same target. A late answer left the earlier row untouched after the reader closed it or its Text surface retired. A provider that synchronously aborted its own surface received one entry across two eligible headers and left zero dialogs attached. The five-argument Flint tab factory passes edition presentation services. The edition consumes the public media provider and binds the dialog to the Text surface. Only the acquired catalogue can identify its record and provide its label. [Dialog witness](../../chrysalis-i/qualification/emergence-ic1/trait-inspection-lifetime.mjs) · [Observed lifetimes](evidence/trait-dialog-lifetime.json) · [Occurrence-owned inspection](../../chrysalis-i/extensions/edition-scholarly-inspection.mjs)

**Green flag.** Sixteen ordinary committed scalars at the end of a Text Block incurred zero calls into either the Trait GUID validator or the Trait interpreter, zero catalogue lookups and zero storage stages with one and then 256 unrelated Trait annotations. One explicit inspection in each configuration entered each function once and performed one lookup. An independent author also created and retargeted a native Property through the public semantic writer, undid and redid it, then reopened the persisted target without a catalogue. This qualifies SDK authorship. The bundled edition provides inspection and visible underlining. A graphical Trait authoring workflow and the persistent graph remain beyond this increment. [Work counts](evidence/trait-work.json) · [V8 counter and positive control](../../chrysalis-i/qualification/emergence-ic1/trait-work.mjs) · [SDK authoring and replay](../../chrysalis-i/test/emergence-trait.test.mjs)

From `metamorphosis/chrysalis-i`, run the following on Node 22.12.0. The dialog probe uses the repository's configured headless Chrome.

```sh
node --experimental-strip-types --test test/emergence-trait.test.mjs
node --experimental-strip-types qualification/emergence-ic1/trait-fidelity.mjs
node --experimental-strip-types qualification/emergence-ic1/trait-defects.mjs
node --experimental-strip-types qualification/emergence-ic1/trait-work.mjs
node --experimental-strip-types qualification/emergence-ic1/trait-inspection-lifetime.mjs
```

## Glossary

- [Trait](../../ontology/glossary.md#concept-trait) — An identified Claim attributing a characteristic to a subject.
- [Entity](../../ontology/glossary.md#concept-entity) — A separately identified participant, such as the person who made an attribution.
- [Property](../../ontology/glossary.md#term-property) — The Document's independently identified annotation referring to a target.
- [Text gap](../../ontology/glossary.md#term-text-gap) — A native boundary measured in Unicode scalars from the beginning of one Block. The start is inclusive and the end exclusive.
