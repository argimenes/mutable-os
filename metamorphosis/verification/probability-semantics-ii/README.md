# IMP-I-030 · Bounded authorial decision

Governing [commission](../folio-c-native-spatial-semantics/spatial-scry-iii.smp#Construct-Probability-Semantics-II) at 68feb993, accepted base 90c3e5a8. Reviewed the [inventory](../probability-semantics-i/README.md) at that base. [Algorithm](../../semanticon/applications/folio/native-spatial.alg.md) and [Semantex](../../semanticon/applications/folio/presentation.stx) precede effects.

## Representation and limits

Use the existing Entity Reference type and its untouched four-field target or bound historical GUID. The optional Property metadata member `mutable/epistemic@1` contains nomination only for UNDECIDED and certainty only for explicitly expressed UNKNOWN, POSSIBLE, PROBABLE or CERTAIN. Omission means NOMINATED and no assessment respectively. An empty, malformed, unsupported or ambiguous explicit payload is invalid. Preserve it for inspection or explicit rejection. No silent repair. Multiple nominations may coexist. Hidden alternatives remain independently authored. A qualitative change to a nominated Link cannot withdraw nomination by itself.

The native command in sdk/standoff.ts, metadata capture and history in core/standoff.ts and application/standoff-codec.mts already carry JSON and restore authored IDs. Neither wire schema negotiates extension judgement. Older readers can preserve bytes while misreporting candidates, including through derived rows they publish. Use qualification-aware readers and writers together. No migration, Core or schema changes. Review mixed-version exchange before adoption across installations.

## Scope and economics

Folio's stored passage lends the native writer. The Scry inspector separates candidates from intersecting assertions. Live intersections and each hit's constituents bound inspection work. The existing saved-block reader serves only the selected annotated interval with an exact generation token. A saved intersection does not claim the whole Property is visible. Count distinct Properties here, preserve current Segment counts in Edition and existing Entity and range units in Scry. Ordinary rendering hides alternatives, with explicit text disclosure. No retained inquiry set or extra Cabinet traversal.

Use the existing saved-standoff original, isEntityReference and targetEntityGuid as the ordinary membership projection. native-index-projection fingerprints the whole row, native-linked-projection requires positive eligibility, CARDex native sources already query by target. Keep original metadata available for annotated retrieval. An attractive list can pass while five references pollute rank. Discriminate by checking an empty ordinary result with five native rows, then a qualification-only change and exact saved generation. Check the original independent editor too.

## Decision requested for bulk

The SemanticCommand union accepts updateProperty or removeProperty for one handle. createRangeProperties shares type, value and metadata across ranges. It cannot express five targets or mixed revisions and removals. Withhold bulk. Consider one purpose-specific native command taking an expected editor generation and exact elected reference changes, validating all targets where required, all old headers, identities, placements, wording and authority before one history installation. No general transaction port. Future witness should substitute an equal-size set and deny the last participant with zero effects, then apply the unchanged mixed set and verify single Undo and Redo. No construction of that command here.

## Glossary

[Property](../../ontology/glossary.md#term-property) denotes an authored assertion. [Segment](../../ontology/glossary.md#term-segment) denotes an identified constituent in Block-local half-open [scalar gaps](../../ontology/glossary.md#term-text-gap).

## Evidence and review

Request separate Human Approval III for single-Property adjudication only. Design e2e52f18, guards 13209f5a and reproducible projection failure at e22baafd (undecided and invalid rows published as ordinary targets). Executable 6d1e0791dfa4726411347a3086cdc86bde598671 and evidence c513a05fd74c3d81ef486ef5858818c352425f2c.

| Observation in [Chrome](evidence/lorenzo.json) | Explicit Save 1 | Explicit Save 2 | Explicit Save 3 |
|---|---:|---:|---:|
| Lorenzo Properties | 5 | 5 | 4 |
| Nominated Entities in live Linked Text | 0 | 1 | 2 |
| Native CARDex sources for those five Entities | 0 | 1 | 2 |
| Eligible saved wording extents including legacy | 1 | 2 | 3 |
| File bytes | 8,949 | 8,863 | 8,225 |

The first Save followed five individual retains. At the same target suppression offered revision. Clearing it deliberately added a sixth Property and left five undecided. Undo removed the extra Link. The second Save changed nomination alone. Then POSSIBLE preserved the first nomination, a second authorial nomination coexisted and rejection replayed 4 → 5 → 4. Final disclosure showed two of each status in both views. Earlier Flint retained the legacy underline, fresh Flint rendered three nominated underlines and acknowledged the exact saved identities. No knowledge-write request or extra replacement. Fixture seeding alone created seven Entities.

[15 guards](evidence/guards.tap) include unavailable-target rejection, substitution during resolution, MI-006 permutation with repeated placements and qualification-only saved removal, partial coverage and restoration. One live header change read one Property at both 1 and 257 headers with no repeat enumeration or wording reads. A trial SQL predicate advanced beyond a bounded empty prefix. Restored the original 100-record physical cursor and verified that guard. Classification occurs during projection before consumers page eligible results. Physical traversal batches can be empty. The live cursor likewise advances by visited headers. Existing explicit SDK typed enumeration and one-Document Save costs remain. No added typing scan, geometry read, durable table or agent path.

Compact UTF-8 JSON increments over empty metadata are 48 bytes for UNDECIDED, 46 for nominated POSSIBLE, 45 for nominated UNKNOWN and 71 for UNDECIDED with PROBABLE. Add one comma for existing metadata. Omitted defaults cost zero extra. The saved original duplicates these bytes as before. Pretty printing and SQLite allocation differ.

Read-only implementer reconciliation against IMP-I-030 found preserved native authority and an explicit refinement to previously implicit Link meaning. The extension reader and reference-decisions.mjs own classification and proof. Scry supplies action and evidence. The private Folio closure calls the existing annotated saved-block read only at its own authenticated owner, interval and acknowledged token. It discloses dirty or unavailable coverage without granting a general reader. Visible names are optional. The full target and Property govern. Flint and Folio ordinary ink suppress alternatives. Flint's annotation labels expose status. The saved CARDex source query and actual Linked Text results were checked, without a mounted CARDex session, full Flint drawer exercise, historical cross-version exchange, large import or performance run. Independent architectural assessment remains pending. Combining with III will require reconciling shared Scry files after both decisions.

From chrysalis-i run npm run check, npm run build:mutable and node --experimental-strip-types qualification/folio-c/browser.mjs --probability. Guard command follows.

```sh
node --experimental-transform-types --test --test-name-pattern='saved membership pages|a live page|legacy defaults|classify before|semantic extent|single decision|qualification-only|Spatial review|last placement|verified partial|Folio|live membership|Cabinet Linked Text observes|one native delta' test/{caching-construction,reference-qualification,folio-spatial-scry,reviewed-mentions,scry-recovery,cabinet-linked-text}.test.mjs
```

For disposable play on loopback port 50565 open Letter.ink in Folio, next Reconstruction page, select Lorenzo and choose Scry then Name. Elect a candidate and use Retain undecided. Reselect Lorenzo and open Inspect references. Saved passage requires a clean acknowledged generation.
